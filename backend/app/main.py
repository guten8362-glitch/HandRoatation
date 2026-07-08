import os
import json
import base64
import asyncio
import time
from typing import List
from fastapi import FastAPI, Depends, WebSocket, WebSocketDisconnect, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session
import logging

from .config import settings
from .database import engine, get_db, Base
from .models import Event, Acknowledgement
from .schemas import AcknowledgementCreate, CalibrationROI
from .cv_pipeline import cv_pipeline
from .alert_engine import alert_engine
from .firebase_helper import send_push_notification

# Setup Logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

# Create database tables
Base.metadata.create_all(bind=engine)

# Create FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend server for real-time patient safety monitoring",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Active WebSocket connections
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                # Connection might be closed, clean up later or ignore
                pass

manager = ConnectionManager()

# Alert Dispatch Callback
def handle_cv_alert(alert_type: str, severity: str, description: str):
    """
    Called by the Alert Engine when a constraint is violated.
    Logs to database, triggers FCM push notification, and broadcasts websocket update.
    """
    # Create DB Session manually (since this runs in the CV thread)
    from .database import SessionLocal
    db = SessionLocal()
    try:
        # Check if this alert type is already active and unacknowledged to avoid duplicate logs
        existing = db.query(Event).filter(
            Event.type == alert_type,
            Event.acknowledged == False
        ).first()
        
        if existing:
            return # Don't log duplicates for active unacknowledged alerts
            
        # Get frame snapshot
        snapshot_b64 = cv_pipeline.get_current_frame_base64()
        
        # Save event to DB
        event = Event(
            bed_id="Bed-01",
            type=alert_type,
            description=description,
            severity=severity,
            snapshot=snapshot_b64,
            acknowledged=False
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        
        logger.info(f"Database event logged: {alert_type} - ID: {event.id}")
        
        # Dispatch Firebase notification
        notification_title = f"🚨 {severity} Alert: Bed-01"
        if alert_type == "CRITICAL":
            notification_title = "🚨🚨 CRITICAL EMERGENCY - Bed-01"
            
        send_push_notification(
            title=notification_title,
            body=description,
            data={
                "event_id": str(event.id),
                "type": alert_type,
                "severity": severity,
                "timestamp": str(event.timestamp)
            }
        )
        
        # Broadcast immediately to websockets
        asyncio.run_coroutine_threadsafe(
            manager.broadcast({
                "msg_type": "new_alert",
                "event": {
                    "id": event.id,
                    "timestamp": event.timestamp.isoformat(),
                    "bed_id": event.bed_id,
                    "type": event.type,
                    "description": event.description,
                    "severity": event.severity,
                    "snapshot": event.snapshot,
                    "acknowledged": False
                }
            }),
            loop
        )
        
    except Exception as e:
        logger.error(f"Error handling CV alert: {e}")
    finally:
        db.close()

# Register the callback in the alert engine
alert_engine.register_callback(handle_cv_alert)

# Startup & Shutdown events
loop = None

@app.on_event("startup")
async def startup_event():
    global loop
    loop = asyncio.get_event_loop()
    cv_pipeline.start()
    logger.info("CV Pipeline started.")

@app.on_event("shutdown")
async def shutdown_event():
    cv_pipeline.stop()
    logger.info("CV Pipeline stopped.")

# WebSocket Endpoint for Live Stream & State Broadcast
@app.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        async def push_state():
            """Continuously push latest pipeline state to the client at ~10 FPS."""
            while True:
                try:
                    status_data = {
                        "msg_type": "status_update",
                        "state": cv_pipeline.current_state,
                        "frame": cv_pipeline.get_current_frame_base64()
                    }
                    await websocket.send_json(status_data)
                except Exception:
                    break
                await asyncio.sleep(0.1)  # 10 FPS push rate

        async def receive_frames():
            """Receive webcam frames from the browser and feed them to the CV pipeline."""
            while True:
                try:
                    data_str = await websocket.receive_text()
                    data = json.loads(data_str)
                    if data.get("type") == "frame":
                        frame_b64 = data.get("data", "")
                        if frame_b64:
                            if "," in frame_b64:
                                frame_b64 = frame_b64.split(",")[1]
                            import numpy as np
                            import cv2
                            img_bytes = base64.b64decode(frame_b64)
                            nparr = np.frombuffer(img_bytes, np.uint8)
                            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                            if frame is not None:
                                # Process in a thread so async loop stays unblocked
                                loop = asyncio.get_event_loop()
                                await loop.run_in_executor(None, cv_pipeline.process_frame, frame)
                except WebSocketDisconnect:
                    break
                except Exception as e:
                    logger.error(f"Error processing client webcam frame: {e}")

        # Run both tasks concurrently — state is always pushed, frames are always received
        await asyncio.gather(push_state(), receive_frames())

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)

# --- API ENDPOINTS ---

@app.get("/api/v1/status")
def get_status():
    """Retrieve current sensor statuses and CV pipeline cache."""
    return cv_pipeline.current_state

@app.get("/api/v1/events", response_model=List[dict])
def get_events(db: Session = Depends(get_db)):
    """Fetch event history sorted by timestamp descending."""
    events = db.query(Event).order_by(Event.timestamp.desc()).limit(50).all()
    result = []
    for e in events:
        ack_data = None
        if e.acknowledgement:
            ack_data = {
                "acknowledged_by": e.acknowledgement.acknowledged_by,
                "acknowledged_at": e.acknowledgement.acknowledged_at.isoformat(),
                "comments": e.acknowledgement.comments
            }
        result.append({
            "id": e.id,
            "timestamp": e.timestamp.isoformat(),
            "bed_id": e.bed_id,
            "type": e.type,
            "description": e.description,
            "severity": e.severity,
            "snapshot": e.snapshot,
            "acknowledged": e.acknowledged,
            "acknowledgement": ack_data
        })
    return result

@app.post("/api/v1/events/{event_id}/acknowledge")
def acknowledge_event(event_id: int, ack_in: AcknowledgementCreate, db: Session = Depends(get_db)):
    """Acknowledge an active event to silence alerts."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    if event.acknowledged:
        return {"status": "already acknowledged"}
        
    # Mark event as acknowledged
    event.acknowledged = True
    
    # Create acknowledgement log
    ack = Acknowledgement(
        event_id=event_id,
        acknowledged_by=ack_in.acknowledged_by,
        comments=ack_in.comments
    )
    db.add(ack)
    db.commit()
    
    # Tell alert engine to silence the specific warning
    alert_engine.acknowledge_alert(event.type)
    
    logger.info(f"Event {event_id} acknowledged by {ack_in.acknowledged_by}")
    return {"status": "success", "event_id": event_id}

@app.post("/api/v1/controls/override")
def control_override(
    pose: str = Body(None),
    oxygen_mask: str = Body(None),
    nebulizer_mask: str = Body(None),
    treatment_active: bool = Body(None),
    force_night_vision: bool = Body(None)
):
    """
    Apply manual overrides on top of live AI detection.
    Set pose/oxygen_mask to 'auto' to revert that field back to AI detection.
    """
    overrides = cv_pipeline.manual_overrides

    if pose is not None:
        if pose == "auto":
            overrides.pop('pose', None)
        else:
            overrides['pose'] = pose

    if oxygen_mask is not None:
        if oxygen_mask == "auto":
            overrides.pop('o2', None)
        else:
            overrides['o2'] = oxygen_mask

    if nebulizer_mask is not None:
        overrides['nebulizer_mask'] = nebulizer_mask

    if treatment_active is not None:
        cv_pipeline.current_state["nebulizer_treatment_active"] = treatment_active

    if force_night_vision is not None:
        if force_night_vision:
            overrides['force_night_vision'] = True
        else:
            overrides.pop('force_night_vision', None)

    logger.info(f"Manual overrides updated: {overrides}")
    return {"status": "overrides applied", "active_overrides": list(overrides.keys())}

@app.post("/api/v1/help_call")
def trigger_help_call():
    """Triggers a patient help call alert via the voice intercom system."""
    alert_engine.help_call_triggered = True
    alert_engine.trigger_alert(
        alert_type="HELP_CALL",
        severity="EMERGENCY",
        description="Patient distress call detected - Voice intercom volume threshold exceeded."
    )
    logger.info("Patient HELP_CALL alert triggered via voice detection.")
    return {"status": "success", "message": "HELP_CALL triggered"}

@app.post("/api/v1/calibration")
def calibrate_roi(cal: CalibrationROI):
    """Calibrate Bed ROI polygon coordinates."""
    from .cv.bed_detector import bed_detector
    bed_detector.set_roi(cal.bed_id, cal.roi_polygon)
    return {"status": "calibration updated", "bed_id": cal.bed_id, "roi_polygon": cal.roi_polygon}

# Serve Frontend static files
from fastapi.responses import FileResponse

frontend_path = "/Users/adhavanbalaji/Downloads/pysio app/Nebulizer/frontend"
if os.path.exists(frontend_path):
    # Serve index.html at root
    @app.get("/", response_class=FileResponse)
    def read_index():
        response = FileResponse(os.path.join(frontend_path, "index.html"))
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
        return response
        
    # Mount subdirectories individually to prevent path shadowing
    css_path = os.path.join(frontend_path, "css")
    js_path = os.path.join(frontend_path, "js")
    
    if os.path.exists(css_path):
        app.mount("/css", StaticFiles(directory=css_path), name="css")
    if os.path.exists(js_path):
        app.mount("/js", StaticFiles(directory=js_path), name="js")
else:
    @app.get("/")
    def read_root():
        return HTMLResponse("<h1>Patient Monitoring Backend Operational</h1><p>Frontend assets not found.</p>")
