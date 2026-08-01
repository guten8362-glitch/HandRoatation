import asyncio
import cv2
import math
import numpy as np
import uvicorn
import time
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import mediapipe as mp

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

mp_pose = mp.solutions.pose
pose = mp_pose.Pose(min_detection_confidence=0.7, min_tracking_confidence=0.7)
mp_drawing = mp.solutions.drawing_utils

# State Machine States
class ExerciseState:
    READY = "READY"
    REFERENCE_LOCKED = "REFERENCE_LOCKED"
    MOVING_UP = "MOVING_UP"
    PEAK = "PEAK"
    MOVING_DOWN = "MOVING_DOWN"
    RETURN_TO_REFERENCE = "RETURN_TO_REFERENCE"
    REP_COMPLETE = "REP_COMPLETE"

class AppState:
    def __init__(self):
        self.active_exercise = None
        self.state = ExerciseState.READY
        self.reference_angle = None
        self.current_angle = 0.0
        self.rep_count = 0
        self.max_flexion = 0.0
        self.rom = 0.0
        self.last_state_change = time.time()
        self.angle_history = []
        self.feedback = "Stand in frame to begin"
        self.reps_history = []
        self.rep_start_time = 0.0
        self.shoulder_history = []
        self.stable_since = time.time()
        self.is_stable = False
        self.active_side = "RIGHT"
        self.movement_direction = ""

    def reset_exercise(self):
        self.state = ExerciseState.READY
        self.reference_angle = None
        self.current_angle = 0.0
        self.rep_count = 0
        self.max_flexion = 0.0
        self.rom = 0.0
        self.angle_history = []
        self.feedback = "Stand in frame to begin"

import threading
import queue

state = AppState()
ws_clients = []
telemetry_queue = queue.Queue()

def calculate_angle_3d(a, b, c):
    """Calculate 3D angle between 3 points."""
    v1 = np.array([a.x - b.x, a.y - b.y, a.z - b.z])
    v2 = np.array([c.x - b.x, c.y - b.y, c.z - b.z])
    
    v1_mag = np.linalg.norm(v1)
    v2_mag = np.linalg.norm(v2)
    
    if v1_mag == 0 or v2_mag == 0:
        return 0.0
        
    dot_product = np.dot(v1, v2)
    angle_rad = math.acos(np.clip(dot_product / (v1_mag * v2_mag), -1.0, 1.0))
    return round(math.degrees(angle_rad))

def validate_patient(landmarks):
    """Bypass distance validation as requested; rely on joint presence."""
    return True, "Patient validated"

def smooth_angle(new_angle, history, window=5):
    history.append(new_angle)
    if len(history) > window:
        history.pop(0)
    return round(sum(history) / len(history))

def process_state_machine(angle, landmarks=None):
    now = time.time()
    time_in_state = now - state.last_state_change
    
    # Tolerances — ankle needs tighter range since foot ROM is ~15-20°
    is_ankle = 'ankle' in (state.active_exercise or '').lower()
    FLEXION_THRESHOLD = 12 if is_ankle else 30  # degrees to trigger MOVING_UP
    RETURN_TOLERANCE  = 8  if is_ankle else 15  # degrees from reference = returned
    
    # Body Stability tracking
    if landmarks:
        shoulder = landmarks.landmark[mp_pose.PoseLandmark.LEFT_SHOULDER]
        if len(state.shoulder_history) > 0:
            prev = state.shoulder_history[-1]
            dist = math.hypot(shoulder.x - prev.x, shoulder.y - prev.y)
            if dist > 0.1: # 10% screen width jump -> whole body moved or person switched!
                state.stable_since = now
                state.is_stable = False
                if state.state != ExerciseState.READY:
                    state.state = ExerciseState.READY
                    state.feedback = "You moved your body! Rep aborted. Stand still."
                    state.reference_angle = None
                    
        state.shoulder_history.append(shoulder)
        if len(state.shoulder_history) > 10:
            state.shoulder_history.pop(0)
            
    if now - state.stable_since > 2.0:
        state.is_stable = True

    if state.state == ExerciseState.READY:
        if not state.is_stable:
            state.feedback = "Stand still for 2 seconds to begin"
            state.reference_angle = None
        else:
            if state.reference_angle is None:
                state.reference_angle = angle
                state.last_state_change = now
                state.feedback = "Hold still for calibration"
            elif abs(angle - state.reference_angle) < 5:
                if time_in_state > 1.0: # 1 second hold for lock
                    state.state = ExerciseState.REFERENCE_LOCKED
                    state.last_state_change = now
                    state.feedback = "Reference Locked. Begin Repetition."
            else:
                # Movement detected before lock, reset calibration
                state.reference_angle = angle
                state.last_state_change = now
            
    elif state.state == ExerciseState.REFERENCE_LOCKED:
        if abs(angle - state.reference_angle) > FLEXION_THRESHOLD:
            # Detect direction of movement
            state.movement_direction = "UPWARD" if angle > state.reference_angle else "DOWNWARD"
            state.state = ExerciseState.MOVING_UP
            state.max_flexion = angle
            state.rep_start_time = now
            state.last_state_change = now
            state.feedback = f"Moving {state.movement_direction}"
            
    elif state.state == ExerciseState.MOVING_UP:
        # Update max flexion (assuming angle decreases during flexion, e.g. elbow)
        # We'll use absolute difference from reference for ROM
        rom_current = abs(angle - state.reference_angle)
        if rom_current > state.rom:
            state.rom = rom_current
            state.max_flexion = angle
            
        # If movement stops for 300ms, consider it peak
        if time_in_state > 0.3:
            # Check if angle is stable
            if abs(angle - state.angle_history[-2]) < 2:
                state.state = ExerciseState.PEAK
                state.last_state_change = now
                state.feedback = "Hold Peak..."
            else:
                state.last_state_change = now # Keep moving
                
    elif state.state == ExerciseState.PEAK:
        if time_in_state > 0.3: # Hold peak for 300ms
            if abs(angle - state.max_flexion) > 10:
                state.state = ExerciseState.MOVING_DOWN
                state.last_state_change = now
                state.feedback = "Controlled Descent"
                
    elif state.state == ExerciseState.MOVING_DOWN:
        if abs(angle - state.reference_angle) < RETURN_TOLERANCE:
            state.state = ExerciseState.RETURN_TO_REFERENCE
            state.last_state_change = now
            
    elif state.state == ExerciseState.RETURN_TO_REFERENCE:
        # Check rep speed
        if now - state.rep_start_time < 0.75: # Too fast (reduced limit by 2X)
            state.feedback = "Too Fast! Rep rejected. Slow down."
            state.state = ExerciseState.READY
            state.rom = 0
            state.last_state_change = now
            return

        # Auto-update reference lock if they extended better than before
        if state.active_exercise:
            ex_lower = state.active_exercise.lower()
            if 'neck' in ex_lower:
                if angle > state.reference_angle:
                    state.reference_angle = angle
            elif 'elbow' in ex_lower or 'knee' in ex_lower:
                # With reversed angle, 0 is perfect rest. 
                # If they return to a smaller angle, they extended better.
                if angle < state.reference_angle:
                    state.reference_angle = angle
                
        state.state = ExerciseState.REP_COMPLETE
        state.last_state_change = now
        
    elif state.state == ExerciseState.REP_COMPLETE:
        state.rep_count += 1
        state.reps_history.append({
            "rep": state.rep_count,
            "side": state.active_side,
            "direction": state.movement_direction,
            "maxFlexion": round(state.max_flexion, 1),
            "rom": round(state.rom, 1),
            "quality": "Excellent" if state.rom > 80 else "Good"
        })
        dir_label = f" ({state.movement_direction})" if state.movement_direction else ""
        state.feedback = f"Rep {state.rep_count} - {state.active_side}{dir_label} Complete!"
        state.rom = 0
        state.state = ExerciseState.READY # Ready for next rep
        state.last_state_change = now

# Global variables for camera thread
latest_frame = None
latest_frame_lock = threading.Lock()

def camera_thread_loop():
    global latest_frame
    cap = cv2.VideoCapture(0)
    
    while True:
        success, frame = cap.read()
        if not success:
            time.sleep(0.1)
            continue
            
        # Flip frame for mirror effect
        frame = cv2.flip(frame, 1)
        h, w, _ = frame.shape
        
        # Convert to RGB for MediaPipe
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = pose.process(rgb_frame)
        
        if results.pose_landmarks:
            landmarks = results.pose_landmarks
            
            # Validation
            is_valid, val_msg = validate_patient(landmarks)
            
            if not is_valid:
                state.feedback = val_msg
                state.state = ExerciseState.READY
                state.reference_angle = None
            else:
                if state.active_exercise:
                    # Calculate relevant angle based on exercise
                    angle = 0.0
                    pt_a = pt_b = pt_c = pt_d = None
                    
                    exercise_lower = state.active_exercise.lower()
                    if 'neck' in exercise_lower:
                        # 3D Neck Flexion: Nose to Shoulder
                        pt_a = landmarks.landmark[mp_pose.PoseLandmark.NOSE]
                        pt_b = landmarks.landmark[mp_pose.PoseLandmark.LEFT_SHOULDER]
                        pt_c = landmarks.landmark[mp_pose.PoseLandmark.LEFT_HIP]
                        state.active_side = "NECK"
                    elif 'elbow' in exercise_lower:
                        # Dynamic Arm Detection based on visibility
                        left_s = landmarks.landmark[mp_pose.PoseLandmark.LEFT_SHOULDER]
                        left_e = landmarks.landmark[mp_pose.PoseLandmark.LEFT_ELBOW]
                        left_w = landmarks.landmark[mp_pose.PoseLandmark.LEFT_WRIST]
                        
                        right_s = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_SHOULDER]
                        right_e = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_ELBOW]
                        right_w = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_WRIST]
                        
                        left_vis = left_s.visibility + left_e.visibility + left_w.visibility
                        right_vis = right_s.visibility + right_e.visibility + right_w.visibility
                        
                        # Due to cv2.flip(frame, 1), MediaPipe's "LEFT" is the user's actual "RIGHT"
                        new_side = "RIGHT" if left_vis > right_vis else "LEFT"
                        
                        if state.state != ExerciseState.READY and new_side != state.active_side:
                            state.state = ExerciseState.READY
                            state.feedback = "Switched arms! Rep aborted."
                            state.reference_angle = None
                            
                        state.active_side = new_side
                        if new_side == "RIGHT": # The flipped left points
                            pt_a, pt_b, pt_c = left_s, left_e, left_w
                        else:
                            pt_a, pt_b, pt_c = right_s, right_e, right_w
                    elif 'knee' in exercise_lower:
                        # Dynamic Leg Detection based on visibility
                        left_s = landmarks.landmark[mp_pose.PoseLandmark.LEFT_SHOULDER]
                        left_h = landmarks.landmark[mp_pose.PoseLandmark.LEFT_HIP]
                        left_k = landmarks.landmark[mp_pose.PoseLandmark.LEFT_KNEE]
                        left_a = landmarks.landmark[mp_pose.PoseLandmark.LEFT_ANKLE]
                        
                        right_s = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_SHOULDER]
                        right_h = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_HIP]
                        right_k = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_KNEE]
                        right_a = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_ANKLE]
                        
                        left_vis = left_k.visibility + left_a.visibility
                        right_vis = right_k.visibility + right_a.visibility
                        
                        # Due to cv2.flip(frame, 1), MediaPipe's "LEFT" is the user's actual "RIGHT"
                        new_side = "RIGHT" if left_vis > right_vis else "LEFT"
                        
                        if state.state != ExerciseState.READY and new_side != state.active_side:
                            state.state = ExerciseState.READY
                            state.feedback = "Switched legs! Rep aborted."
                            state.reference_angle = None
                            
                        state.active_side = new_side
                        if new_side == "RIGHT": # The flipped left points
                            pt_a, pt_b, pt_c, pt_d = left_s, left_h, left_k, left_a
                        else:
                            pt_a, pt_b, pt_c, pt_d = right_s, right_h, right_k, right_a
                    elif 'ankle' in exercise_lower:
                        # Ankle Pump (sitting): detect ACTIVE foot by angle deviation.
                        # Both feet are visible; the one that is moving more is the active one.
                        left_k  = landmarks.landmark[mp_pose.PoseLandmark.LEFT_KNEE]
                        left_an = landmarks.landmark[mp_pose.PoseLandmark.LEFT_ANKLE]
                        left_ft = landmarks.landmark[mp_pose.PoseLandmark.LEFT_FOOT_INDEX]
                        right_k  = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_KNEE]
                        right_an = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_ANKLE]
                        right_ft = landmarks.landmark[mp_pose.PoseLandmark.RIGHT_FOOT_INDEX]
                        
                        # Angle deviation from 90° (neutral sitting) for each foot
                        left_raw_ang  = calculate_angle_3d(left_k,  left_an,  left_ft)
                        right_raw_ang = calculate_angle_3d(right_k, right_an, right_ft)
                        left_dev  = abs(left_raw_ang  - 90)
                        right_dev = abs(right_raw_ang - 90)
                        
                        # Active foot = the one with biggest angular deviation (= the one being moved)
                        # Due to cv2.flip(frame, 1), MediaPipe LEFT = user's actual RIGHT
                        if abs(left_dev - right_dev) > 8:  # clear winner
                            new_side = "RIGHT" if left_dev > right_dev else "LEFT"
                        else:
                            new_side = state.active_side  # hold current to prevent flicker
                        
                        if state.state != ExerciseState.READY and new_side != state.active_side:
                            state.state = ExerciseState.READY
                            state.feedback = "Switched feet! Rep aborted."
                            state.reference_angle = None
                        
                        state.active_side = new_side
                        if new_side == "RIGHT":  # MediaPipe LEFT = user's RIGHT (flipped)
                            pt_a, pt_b, pt_c = left_k, left_an, left_ft
                        else:
                            pt_a, pt_b, pt_c = right_k, right_an, right_ft
                    
                    if pt_a and pt_b and pt_c:
                        if pt_d:
                            # Knee Flexion: Angle at Knee (Hip -> Knee -> Ankle)
                            raw_angle = calculate_angle_3d(pt_b, pt_c, pt_d)
                        else:
                            # Elbow/Neck/Ankle: Angle at pt_b
                            raw_angle = calculate_angle_3d(pt_a, pt_b, pt_c)
                        
                        # Reverse angle ONLY for Elbow and Knee Flexion (0 at rest, increases at peak)
                        if 'elbow' in exercise_lower or 'knee' in exercise_lower:
                            raw_angle = 180 - raw_angle
                            
                        state.current_angle = smooth_angle(raw_angle, state.angle_history)
                        process_state_machine(state.current_angle, landmarks)
                        
                        # Visualization — high contrast: black outline + bright cyan lines
                        LINE_COLOR = (0, 255, 255)   # Bright cyan
                        OUTLINE_COLOR = (0, 0, 0)    # Black outline for contrast
                        DOT_COLOR = (57, 255, 20)    # Neon green
                        
                        # Draw black outline first (thicker), then cyan line on top
                        a_px = (int(pt_a.x*w), int(pt_a.y*h))
                        b_px = (int(pt_b.x*w), int(pt_b.y*h))
                        c_px = (int(pt_c.x*w), int(pt_c.y*h))
                        
                        cv2.line(frame, a_px, b_px, OUTLINE_COLOR, 8)
                        cv2.line(frame, a_px, b_px, LINE_COLOR, 4)
                        cv2.line(frame, b_px, c_px, OUTLINE_COLOR, 8)
                        cv2.line(frame, b_px, c_px, LINE_COLOR, 4)
                        
                        # Endpoint dots: black outline + neon green fill
                        cv2.circle(frame, a_px, 10, OUTLINE_COLOR, -1)
                        cv2.circle(frame, a_px, 7, DOT_COLOR, -1)
                        
                        if pt_d:
                            d_px = (int(pt_d.x*w), int(pt_d.y*h))
                            cv2.line(frame, c_px, d_px, OUTLINE_COLOR, 8)
                            cv2.line(frame, c_px, d_px, LINE_COLOR, 4)
                            cv2.circle(frame, d_px, 10, OUTLINE_COLOR, -1)
                            cv2.circle(frame, d_px, 7, DOT_COLOR, -1)
                            cv2.circle(frame, b_px, 10, OUTLINE_COLOR, -1)
                            cv2.circle(frame, b_px, 7, DOT_COLOR, -1)
                            vertex_px = c_px
                        else:
                            cv2.circle(frame, c_px, 10, OUTLINE_COLOR, -1)
                            cv2.circle(frame, c_px, 7, DOT_COLOR, -1)
                            vertex_px = b_px
                        
                        # Vertex joint: large orange pulsing circle
                        cv2.circle(frame, vertex_px, 18, OUTLINE_COLOR, -1)
                        cv2.circle(frame, vertex_px, 15, (0, 140, 255), -1)   # orange
                        cv2.circle(frame, vertex_px, 18, (255, 255, 255), 2)  # white ring
                        
                        # Angle text label near vertex
                        angle_text = f"{int(state.current_angle)}"
                        tx, ty = vertex_px[0] + 22, vertex_px[1] - 10
                        cv2.rectangle(frame, (tx - 4, ty - 22), (tx + 60, ty + 6), (0, 0, 0), -1)
                        cv2.putText(frame, angle_text + chr(176), (tx, ty), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 255), 2)

            # Broadcast WebSocket Telemetry via queue
            payload = {
                "currentAngle": state.current_angle,
                "exerciseState": state.state,
                "repCount": state.rep_count,
                "feedback": state.feedback,
                "activeSide": state.active_side,
                "movementDirection": state.movement_direction,
                "rom": state.rom,
                "maximumAngle": state.max_flexion,
                "quality": 95 if state.rom > 80 else (75 if state.rom > 50 else 50)
            }
            
            # Non-blocking put
            if telemetry_queue.qsize() < 10:
                telemetry_queue.put(payload)

        # Debug overlay: show active exercise top-left (not blocking feet)
        debug_label = f"Active: {state.active_exercise or 'None'}"
        cv2.putText(frame, debug_label, (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 80, 255), 2)
        
        # Encode frame safely
        ret, buffer = cv2.imencode('.jpg', frame)
        if ret:
            with latest_frame_lock:
                latest_frame = buffer.tobytes()

# Start camera thread
threading.Thread(target=camera_thread_loop, daemon=True).start()

def generate_frames():
    while True:
        with latest_frame_lock:
            frame_bytes = latest_frame
            
        if frame_bytes is not None:
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
        time.sleep(0.03) # ~30fps yield limit

@app.get("/video_feed")
async def video_feed():
    return StreamingResponse(generate_frames(), media_type="multipart/x-mixed-replace; boundary=frame")

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    ws_clients.append(websocket)
    try:
        while True:
            # We don't expect client to send much, just keep alive
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        if websocket in ws_clients:
            ws_clients.remove(websocket)

@app.on_event("startup")
async def startup_event():
    # Background task to send telemetry queue to websockets safely
    async def broadcast_loop():
        while True:
            try:
                # Get all items in queue (non-blocking)
                while not telemetry_queue.empty():
                    payload = telemetry_queue.get_nowait()
                    disconnected = []
                    for client in ws_clients:
                        try:
                            await client.send_json(payload)
                        except Exception:
                            disconnected.append(client)
                    
                    for d in disconnected:
                        if d in ws_clients:
                            ws_clients.remove(d)
                
                await asyncio.sleep(0.05) # 20fps telemetry max
            except Exception as e:
                print("Broadcast error", e)
                await asyncio.sleep(1)

    asyncio.create_task(broadcast_loop())

class SetExerciseReq(BaseModel):
    exercise: str

@app.post("/set_exercise")
async def set_exercise(req: SetExerciseReq):
    state.active_exercise = req.exercise
    state.reset_exercise()
    return {"status": "success"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
