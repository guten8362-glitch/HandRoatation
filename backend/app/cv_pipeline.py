import cv2
import time
import base64
import threading
from typing import Optional
from .config import settings
from .cv.simulator import patient_simulator
from .cv.bed_detector import bed_detector
from .cv.patient_detector import patient_detector
from .cv.pose_estimator import pose_estimator
from .cv.mask_detector import mask_detector
from .alert_engine import alert_engine

class CVPipeline:
    def __init__(self):
        self.yolo_model = None
        self.cap = None
        self.running = False
        self.thread: Optional[threading.Thread] = None
        
        # Manual overrides applied on top of live AI detection
        # Keys: 'pose', 'o2', 'nebulizer_mask', 'force_night_vision'
        # Set a key to override; delete the key to revert to AI auto-detection
        self.manual_overrides: dict = {}
        
        # State caches
        self.current_frame: Optional[bytes] = None # JPEG bytes
        self.current_state = {
            "bed_id": "Bed-01",
            "patient_status": "lying",
            "bed_status": "occupied",
            "oxygen_mask_status": "correctly_worn",
            "nebulizer_status": "ON",
            "nebulizer_treatment_active": True,
            "camera_health": "Healthy",
            "fps": 0,
            "latency_ms": 0,
            "ai_confidence": 0.95,
            "buzzer_active": False,
            "dashboard_color": "green",
            "status_message": "Patient Normal",
            "simulation_mode": False,
            "night_vision": False
        }
        
        self.fps_counter = 0
        self.fps_start_time = time.time()
        self.last_client_frame_time = 0
        
        # Always start in live camera mode
        self._init_yolo()

    def _init_yolo(self):
        try:
            from ultralytics import YOLO
            # Load yolov8n or yolo11n
            self.yolo_model = YOLO("yolov8n.pt")
            print("YOLO model loaded successfully.")
        except Exception as e:
            print(f"Could not load YOLO model: {e}. Defaulting to high-quality simulation mode.")
            settings.SIMULATION_MODE = True

    def start(self):
        if self.running:
            return
        self.running = True
        self.thread = threading.Thread(target=self._run_pipeline_loop, daemon=True)
        self.thread.start()

    def stop(self):
        self.running = False
        if self.cap:
            self.cap.release()
            self.cap = None
        if self.thread:
            self.thread.join()

    def _run_pipeline_loop(self):
        """Live camera pipeline loop — always uses real-time webcam capture."""
        print("Starting Live Camera CV Pipeline Loop...")
        self.fps_start_time = time.time()
        
        while self.running:
            loop_start = time.time()
            
            # Live Camera Mode: use backend capture when client browser is not streaming frames
            if time.time() - self.last_client_frame_time > 2.0:
                if self.cap is None or not self.cap.isOpened():
                    print("Client is not streaming. Attempting to open backend camera...")
                    self.cap = cv2.VideoCapture(0)
                    if not self.cap.isOpened():
                        self.cap = cv2.VideoCapture(1)
                
                if self.cap is not None and self.cap.isOpened():
                    ret, raw_frame = self.cap.read()
                    if ret and raw_frame is not None:
                        self.process_frame(raw_frame, is_client=False)
                        elapsed = time.time() - loop_start
                        sleep_time = max(0.005, (1.0 / settings.FPS_TARGET) - elapsed)
                        time.sleep(sleep_time)
                    else:
                        print("Failed to read from backend camera.")
                        time.sleep(0.1)
                else:
                    print("Backend camera unavailable.")
                    time.sleep(0.5)
            else:
                # Client streaming is active — release backend camera to avoid device lockup
                if self.cap is not None:
                    self.cap.release()
                    self.cap = None
                time.sleep(0.1)

    def process_frame(self, frame, is_client=True):
        if is_client:
            self.last_client_frame_time = time.time()
        loop_start = time.time()
        h, w = frame.shape[:2]
        patient_detected = False
        patient_box = []
        joints = {}
        o2_state = "correctly_worn"
        neb_state = "ON"
        confidence = 0.95
        
        try:
            if pose_estimator.pose_model is None:
                pose_estimator._init_yolo_pose()
                
            results = pose_estimator.pose_model.track(frame, persist=True, classes=[0], verbose=False)
            
            # Extract pose keypoints
            joints = pose_estimator.estimate_pose_from_yolo(results)
            
            # Find box for the main person with highest overlap with bed
            if results and len(results[0].boxes) > 0:
                best_box = None
                max_overlap = -1.0
                
                for box in results[0].boxes:
                    xyxy = box.xyxy[0].tolist()
                    p_box = [int(x) for x in xyxy]
                    overlap = bed_detector.check_overlap(p_box, "Bed-01", w, h)
                    if overlap > max_overlap:
                        max_overlap = overlap
                        best_box = p_box
                        
                if best_box:
                    patient_detected = True
                    patient_box = best_box
                    
            if patient_detected and joints:
                patient_status = pose_estimator.classify_pose_state(joints, "Bed-01")
                o2_state, neb_state = mask_detector.detect_masks(frame, face_landmarks=joints)
            else:
                patient_status = "outside"
                o2_state = "removed"
                neb_state = "OFF"
        except Exception as e:
            print(f"Camera CV processing error: {e}")
            patient_status = "outside"
            o2_state = "removed"
            neb_state = "OFF"
        
        # ---- Apply Manual Overrides (nurse control panel) ----
        if 'pose' in self.manual_overrides:
            patient_status = self.manual_overrides['pose']
        if 'o2' in self.manual_overrides:
            o2_state = self.manual_overrides['o2']
        if 'nebulizer_mask' in self.manual_overrides:
            neb_state = self.manual_overrides['nebulizer_mask']
            
        # Draw visual overlays (boxes and skeleton dots, but NO text/words)
        self._draw_overlays(frame, patient_detected, patient_box, joints, patient_status, o2_state, neb_state)
        
        # Determine low light status for automatic night vision switching
        try:
            gray_img = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            avg_luminance = float(cv2.mean(gray_img)[0])
        except Exception:
            avg_luminance = 100.0
        
        night_vision_active = avg_luminance < 40.0
        
        # Manual override: nurse can force night vision on from control panel
        if self.manual_overrides.get('force_night_vision', False):
            night_vision_active = True
        
        # Apply green night vision filter
        if night_vision_active:
            gray_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            nv_frame = np.zeros_like(frame)
            nv_frame[:, :, 1] = gray_frame # Green channel gets intensity
            nv_frame[:, :, 0] = cv2.multiply(gray_frame, 0.15) # tint blue
            nv_frame[:, :, 2] = cv2.multiply(gray_frame, 0.15) # tint red
            for y_line in range(0, h, 4):
                cv2.line(nv_frame, (0, y_line), (w, y_line), (0, 30, 0), 1)
            label = "IR NIGHT VISION - ACTIVE" if self.manual_overrides.get('force_night_vision') else "LOW LIGHT - AUTO IR MODE"
            cv2.putText(nv_frame, label, (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            np.copyto(frame, nv_frame)

        # Determine pose state and process alerts
        neb_active = self.current_state["nebulizer_treatment_active"]
        alerts_status = alert_engine.process_states(
            patient_state=patient_status,
            o2_mask_state=o2_state,
            neb_mask_state=neb_state,
            neb_treatment_active=neb_active
        )
        
        # Compute FPS and Latency
        self.fps_counter += 1
        now = time.time()
        if now - self.fps_start_time >= 1.0:
            self.current_state["fps"] = self.fps_counter
            self.fps_counter = 0
            self.fps_start_time = now
            
        latency = int((time.time() - loop_start) * 1000)
        
        # Update current state cache
        self.current_state.update({
            "patient_status": patient_status,
            "bed_status": "occupied" if patient_status in ["lying", "sleeping", "sitting", "sitting_edge"] else "empty",
            "oxygen_mask_status": o2_state,
            "nebulizer_status": neb_state,
            "nebulizer_treatment_active": neb_active,
            "latency_ms": latency,
            "ai_confidence": confidence,
            "buzzer_active": alerts_status["buzzer_active"],
            "dashboard_color": alerts_status["dashboard_color"],
            "status_message": alerts_status["status_message"],
            "camera_health": "Healthy",
            "simulation_mode": False,
            "night_vision": night_vision_active
        })
        
        # Compress Frame to JPEG
        ret, jpeg = cv2.imencode('.jpg', frame)
        if ret:
            self.current_frame = jpeg.tobytes()

    def _draw_overlays(self, frame, patient_detected, patient_box, joints, patient_status, o2_state, neb_state):
        h, w = frame.shape[:2]
        
        # Draw Bed ROI
        roi_polygon = bed_detector.get_roi_pixel_polygon("Bed-01", w, h)
        is_alert = patient_status in ["standing", "outside"]
        roi_color = (0, 0, 255) if is_alert else (255, 255, 0)
        cv2.polylines(frame, [roi_polygon], True, roi_color, 2)
                    
        # Draw patient box
        if patient_detected:
            box_color = (0, 255, 0) if patient_status == "lying" else (0, 165, 255) if patient_status == "sitting_edge" else (0, 0, 255)
            cv2.rectangle(frame, (patient_box[0], patient_box[1]), (patient_box[2], patient_box[3]), box_color, 2)
            
            # Draw MediaPipe skeleton
            skeleton_connections = [
                ("nose", "neck"), ("neck", "r_shoulder"), ("neck", "l_shoulder"),
                ("r_shoulder", "r_hip"), ("l_shoulder", "l_hip"), ("r_hip", "l_hip"),
                ("r_hip", "r_knee"), ("l_hip", "l_knee"), ("r_knee", "r_ankle"), ("l_knee", "l_ankle")
            ]
            for start_j, end_j in skeleton_connections:
                if start_j in joints and end_j in joints:
                    pt1 = (int(joints[start_j][0] * w), int(joints[start_j][1] * h))
                    pt2 = (int(joints[end_j][0] * w), int(joints[end_j][1] * h))
                    cv2.line(frame, pt1, pt2, (200, 200, 200), 2)
                    
            for joint, coord in joints.items():
                pt = (int(coord[0] * w), int(coord[1] * h))
                cv2.circle(frame, pt, 5, (255, 0, 0), -1)

    def get_current_frame_base64(self) -> str:
        """Returns the current frame as base64 string for embedding in API responses."""
        if self.current_frame is None:
            return ""
        return base64.b64encode(self.current_frame).decode('utf-8')

cv_pipeline = CVPipeline()
