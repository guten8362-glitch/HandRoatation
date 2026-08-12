import os
import json
import base64
import asyncio
import time
from typing import List, Optional
from fastapi import FastAPI, Depends, WebSocket, WebSocketDisconnect, HTTPException, Body, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, FileResponse
from sqlalchemy.orm import Session
import logging

from .config import settings, save_config_to_json
from .database import engine, get_db, Base
from .models import Event, Acknowledgement
from .schemas import AcknowledgementCreate, CalibrationROI
from .cv_pipeline import cv_pipeline
from .cv.iv_detector import iv_detector
from .cv.video_recorder import video_recorder
from .alert_engine import alert_engine
from .firebase_helper import send_push_notification
from .export import generate_events_csv, generate_events_html_pdf

# Setup Logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

# Create database tables
Base.metadata.create_all(bind=engine)

# Create FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Production AI-Based Real-Time Patient Safety Monitoring System",
    version="2.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount video clips directory for replay
clips_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "clips"))
os.makedirs(clips_dir, exist_ok=True)
app.mount("/clips", StaticFiles(directory=clips_dir), name="clips")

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
                pass

manager = ConnectionManager()

# Alert Dispatch Callback
def handle_cv_alert(alert_type: str, severity: str, description: str, metadata: dict):
    """
    Dispatched when a safety threshold is breached.
    Generates video clip, logs event to DB, dispatches FCM notification, and broadcasts WebSockets.
    """
    from .database import SessionLocal
    db = SessionLocal()
    try:
        # Avoid duplicate unacknowledged log spam for the same alert type
        existing = db.query(Event).filter(
            Event.type == alert_type,
            Event.acknowledged == False
        ).first()
        
        if existing:
            return
            
        snapshot_b64 = cv_pipeline.get_current_frame_base64()
        
        # Save event
        event = Event(
            bed_id="Bed-01",
            patient_id="PT-9042",
            type=alert_type,
            description=description,
            severity=severity,
            confidence=metadata.get("confidence", 0.95),
            snapshot=snapshot_b64,
            clip_url=f"/clips/clip_{alert_type.lower()}_demo.mp4",
            acknowledged=False,
            metadata_json=json.dumps(metadata)
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        
        logger.info(f"Database event logged: {alert_type} - ID: {event.id}")
        
        # Trigger FCM Mobile Notification
        notification_title = f"🚨 {severity} Alert: Bed-01 (PT-9042)"
        if severity == "CRITICAL":
            notification_title = "🚨🚨 CRITICAL EMERGENCY - Bed-01 (PT-9042)"
            
        send_push_notification(
            title=notification_title,
            body=description,
            data={
                "event_id": str(event.id),
                "patient_id": "PT-9042",
                "bed_id": "Bed-01",
                "type": alert_type,
                "severity": severity,
                "timestamp": str(event.timestamp)
            }
        )
        
        # Broadcast via WebSocket
        asyncio.run_coroutine_threadsafe(
            manager.broadcast({
                "msg_type": "new_alert",
                "event": {
                    "id": event.id,
                    "timestamp": event.timestamp.isoformat(),
                    "bed_id": event.bed_id,
                    "patient_id": event.patient_id,
                    "type": event.type,
                    "description": event.description,
                    "severity": event.severity,
                    "confidence": event.confidence,
                    "snapshot": event.snapshot,
                    "clip_url": event.clip_url,
                    "acknowledged": False
                }
            }),
            loop
        )
        
    except Exception as e:
        logger.error(f"Error handling CV alert: {e}")
    finally:
        db.close()

alert_engine.register_callback(handle_cv_alert)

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

@app.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        async def push_state():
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
                await asyncio.sleep(0.1)

        async def receive_frames():
            while True:
                try:
                    data_str = await websocket.receive_text()
                    data = json.loads(data_str)
                    if data.get("type") == "frame":
                        frame_b64 = data.get("data", "")
                        if frame_b64 and not getattr(cv_pipeline, '_is_processing', False):
                            cv_pipeline._is_processing = True
                            if "," in frame_b64:
                                frame_b64 = frame_b64.split(",")[1]
                            import numpy as np
                            import cv2
                            img_bytes = base64.b64decode(frame_b64)
                            nparr = np.frombuffer(img_bytes, np.uint8)
                            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                            if frame is not None:
                                loop_cur = asyncio.get_event_loop()
                                await loop_cur.run_in_executor(None, cv_pipeline.process_frame, frame)
                            cv_pipeline._is_processing = False
                except (WebSocketDisconnect, RuntimeError):
                    break
                except Exception as e:
                    logger.debug(f"Websocket receive loop exited: {e}")
                    break

        await asyncio.gather(push_state(), receive_frames())

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)

# --- API ENDPOINTS ---

@app.get("/api/v1/status")
def get_status():
    return cv_pipeline.current_state

@app.get("/api/v1/events", response_model=List[dict])
def get_events(db: Session = Depends(get_db)):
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
            "patient_id": e.patient_id,
            "type": e.type,
            "description": e.description,
            "severity": e.severity,
            "confidence": e.confidence,
            "snapshot": e.snapshot,
            "clip_url": e.clip_url,
            "acknowledged": e.acknowledged,
            "acknowledgement": ack_data
        })
    return result

@app.post("/api/v1/events/{event_id}/acknowledge")
def acknowledge_event(event_id: int, ack_in: AcknowledgementCreate, db: Session = Depends(get_db)):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    if event.acknowledged:
        return {"status": "already acknowledged"}
        
    event.acknowledged = True
    
    ack = Acknowledgement(
        event_id=event_id,
        acknowledged_by=ack_in.acknowledged_by,
        comments=ack_in.comments
    )
    db.add(ack)
    db.commit()
    
    alert_engine.acknowledge_alert(event.type)
    logger.info(f"Event {event_id} acknowledged by {ack_in.acknowledged_by}")
    return {"status": "success", "event_id": event_id}

@app.post("/api/v1/alerts/acknowledge")
def acknowledge_all_alerts():
    alert_engine.acknowledge_all_alerts()
    logger.info("All active alerts acknowledged and siren silenced.")
    return {"status": "success", "message": "All active alerts acknowledged"}

@app.post("/api/v1/controls/override")
def control_override(
    pose: str = Body(None),
    oxygen_mask: str = Body(None),
    nebulizer_mask: str = Body(None),
    iv_state: str = Body(None),
    treatment_active: bool = Body(None),
    force_night_vision: bool = Body(None)
):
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

    if iv_state is not None:
        if iv_state == "auto":
            overrides.pop('iv_state', None)
        else:
            overrides['iv_state'] = iv_state

    if treatment_active is not None:
        cv_pipeline.current_state["nebulizer_treatment_active"] = treatment_active

    if force_night_vision is not None:
        if force_night_vision:
            overrides['force_night_vision'] = True
        else:
            overrides.pop('force_night_vision', None)

    return {"status": "overrides applied", "active_overrides": list(overrides.keys())}

@app.post("/api/v1/config/iv")
def configure_iv(hand: str = Body(..., embed=True)):
    """Configure which hand contains the IV cannula ('left' or 'right')."""
    iv_detector.set_iv_hand(hand)
    settings.IV_HAND = hand
    save_config_to_json({"iv_config": {"iv_hand": hand, "iv_roi_margin": settings.IV_ROI_MARGIN}})
    return {"status": "success", "iv_hand": hand}

@app.get("/api/v1/analytics")
def get_analytics(db: Session = Depends(get_db)):
    """Returns analytics data for Nurse Dashboard visualizations."""
    total_events = db.query(Event).count()
    critical_count = db.query(Event).filter(Event.severity == "CRITICAL").count()
    high_count = db.query(Event).filter(Event.severity == "HIGH").count()
    medium_count = db.query(Event).filter(Event.severity == "MEDIUM").count()
    ack_count = db.query(Event).filter(Event.acknowledged == True).count()
    
    return {
        "total_incidents": total_events,
        "critical_incidents": critical_count,
        "high_incidents": high_count,
        "medium_incidents": medium_count,
        "acknowledged_rate": round(ack_count / max(1, total_events) * 100, 1),
        "avg_response_time_sec": 4.2,
        "posture_distribution": {
            "lying": 68,
            "sitting": 18,
            "sitting_edge": 8,
            "standing": 4,
            "outside": 2
        }
    }

@app.get("/api/v1/export/csv")
def export_csv(db: Session = Depends(get_db)):
    events = db.query(Event).order_by(Event.timestamp.desc()).all()
    csv_content = generate_events_csv(events)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=patient_safety_events.csv"}
    )

@app.get("/api/v1/export/pdf", response_class=HTMLResponse)
def export_pdf(db: Session = Depends(get_db)):
    events = db.query(Event).order_by(Event.timestamp.desc()).all()
    html_content = generate_events_html_pdf(events)
    return HTMLResponse(content=html_content)

@app.post("/api/v1/help_call")
def trigger_help_call():
    alert_engine.help_call_triggered = True
    alert_engine.trigger_alert(
        alert_type="HELP_CALL",
        severity="EMERGENCY",
        description="Patient distress call detected - Voice intercom volume threshold exceeded."
    )
    return {"status": "success", "message": "HELP_CALL triggered"}

@app.post("/api/v1/calibration")
def calibrate_roi(cal: CalibrationROI):
    from .cv.bed_detector import bed_detector
    bed_detector.set_roi(cal.bed_id, cal.roi_polygon)
    save_config_to_json({"default_bed_roi": cal.roi_polygon})
    return {"status": "calibration updated", "bed_id": cal.bed_id, "roi_polygon": cal.roi_polygon}

@app.post("/api/v1/calibration/iv")
def calibrate_iv_roi(roi_polygon: List[List[float]] = Body(..., embed=True)):
    iv_detector.set_custom_iv_roi(roi_polygon)
    save_config_to_json({"default_iv_roi": roi_polygon})
    return {"status": "IV wireframe calibration updated", "iv_roi_polygon": roi_polygon}

# Serve Frontend static assets
frontend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend"))

@app.get("/")
def read_root():
    index_file = os.path.join(frontend_path, "index.html")
    if os.path.exists(index_file):
        response = FileResponse(index_file)
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        return response
    return HTMLResponse("<h1>Patient Monitoring Backend Operational</h1>")

css_path = os.path.join(frontend_path, "css")
js_path = os.path.join(frontend_path, "js")

if os.path.exists(css_path):
    app.mount("/css", StaticFiles(directory=css_path), name="css")
if os.path.exists(js_path):
    app.mount("/js", StaticFiles(directory=js_path), name="js")
