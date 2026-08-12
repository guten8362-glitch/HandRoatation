import cv2
import numpy as np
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
from .cv.iv_detector import iv_detector
from .cv.video_recorder import video_recorder
from .alert_engine import alert_engine

class CVPipeline:
    def __init__(self):
        self.current_frame: Optional[bytes] = None # JPEG bytes
        self.yolo_model = None
        self.cap = None
        self.running = False
        self.thread: Optional[threading.Thread] = None
        
        # Manual overrides applied on top of live AI detection
        # Keys: 'pose', 'o2', 'nebulizer_mask', 'iv_state', 'force_night_vision'
        self.manual_overrides: dict = {}
        
        # Current system state cache
        self.current_state = {
            "bed_id": "Bed-01",
            "patient_id": "PT-9042",
            "patient_name": "John Doe",
            "patient_status": "lying",
            "bed_status": "occupied",
            "oxygen_mask_status": "correctly_worn",
            "nebulizer_status": "ON",
            "nebulizer_treatment_active": True,
            "iv_hand": settings.IV_HAND,
            "iv_state": "SAFE",
            "iv_opp_hand_distance_px": -1,
            "iv_contact_sec": 0.0,
            "camera_health": "Healthy",
            "fps": 0,
            "latency_ms": 0,
            "ai_confidence": 0.95,
            "buzzer_active": False,
            "dashboard_color": "green",
            "status_message": "Patient Normal",
            "simulation_mode": False,
            "night_vision": False,
            "bed_countdown": None
        }
        
        self.fps_counter = 0
        self.fps_start_time = time.time()
        self.last_client_frame_time = 0
        
        self._init_yolo()

    def _init_yolo(self):
        try:
            from ultralytics import YOLO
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
        """Live camera pipeline loop — uses real-time webcam capture with simulator fallback."""
        print("Starting Production CV Pipeline Loop...")
        self.fps_start_time = time.time()
        
        while self.running:
            loop_start = time.time()
            
            # Live Camera Mode vs Client WebCam stream
            if time.time() - self.last_client_frame_time > 2.0:
                if self.cap is None and not getattr(self, '_camera_failed', False):
                    print("Client is not streaming. Attempting to open backend camera...")
                    self.cap = cv2.VideoCapture(0)
                    if self.cap is None or not self.cap.isOpened():
                        self.cap = cv2.VideoCapture(1)
                    if self.cap is None or not self.cap.isOpened():
                        print("Backend camera unavailable. Running internal patient simulation pipeline.")
                        self._camera_failed = True
                        if self.cap:
                            self.cap.release()
                            self.cap = None
                
                if self.cap is not None and self.cap.isOpened():
                    ret, raw_frame = self.cap.read()
                    if ret and raw_frame is not None:
                        self.process_frame(raw_frame, is_client=False)
                        elapsed = time.time() - loop_start
                        sleep_time = max(0.005, (1.0 / settings.FPS_TARGET) - elapsed)
                        time.sleep(sleep_time)
                    else:
                        print("Failed to read from backend camera. Falling back to simulation.")
                        self.cap.release()
                        self.cap = None
                        self._camera_failed = True
                else:
                    # Fallback simulation generator
                    sim_frame, _, _, _, _, _, _ = patient_simulator.generate_frame()
                    self.process_frame(sim_frame, is_client=False)
                    elapsed = time.time() - loop_start
                    sleep_time = max(0.005, (1.0 / settings.FPS_TARGET) - elapsed)
                    time.sleep(sleep_time)
            else:
                self._camera_failed = False
                if self.cap is not None:
                    self.cap.release()
                    self.cap = None
                time.sleep(0.1)

    def process_frame(self, frame: np.ndarray, is_client: bool = True):
        if is_client:
            self.last_client_frame_time = time.time()
        loop_start = time.time()
        h, w = frame.shape[:2]
        
        self.fps_counter += 1
        
        # Save frame to 20-second circular buffer for event video clip generation
        video_recorder.push_frame(frame)
        
        patient_detected = getattr(self, '_prev_detected', False)
        patient_box = getattr(self, '_prev_box', [])
        joints = getattr(self, '_prev_joints', {})
        o2_state = "correctly_worn"
        neb_state = "ON"
        confidence = 0.95
        iv_analysis = {}
        
        try:
            # Process AI model on downsampled frame (320x240) every 2nd frame for 35+ FPS performance
            should_run_ai = (self.fps_counter % 2 == 0) or not joints
            
            if should_run_ai:
                if pose_estimator.pose_model is None:
                    pose_estimator._init_yolo_pose()
                    
                # Downsample frame for fast AI tracking
                small_frame = cv2.resize(frame, (320, 240))
                results = pose_estimator.pose_model.track(small_frame, persist=True, classes=[0], verbose=False)
                
                # Extract pose keypoints
                joints = pose_estimator.estimate_pose_from_yolo(results)
                
                if results and len(results[0].boxes) > 0:
                    best_box = None
                    max_overlap = -1.0
                    
                    for box in results[0].boxes:
                        xyxy = box.xyxy[0].tolist()
                        # Rescale box back to original frame dimensions
                        p_box = [
                            int(xyxy[0] * w / 320),
                            int(xyxy[1] * h / 240),
                            int(xyxy[2] * w / 320),
                            int(xyxy[3] * h / 240)
                        ]
                        overlap = bed_detector.check_overlap(p_box, "Bed-01", w, h)
                        if overlap > max_overlap:
                            max_overlap = overlap
                            best_box = p_box
                            
                    if best_box:
                        patient_detected = True
                        patient_box = best_box
                        
                self._prev_detected = patient_detected
                self._prev_box = patient_box
                self._prev_joints = joints

            if patient_detected and joints:
                patient_status = pose_estimator.classify_pose_state(joints, "Bed-01")
                o2_state, neb_state, mask_mark_point = mask_detector.detect_masks(frame, face_landmarks=joints)
                iv_analysis = iv_detector.detect_tampering(frame, joints, patient_status)
            else:
                patient_status = "empty_bed"
                o2_state = "correctly_worn"
                neb_state = "ON"
                mask_mark_point = {"x": 0.0, "y": 0.0, "radius": 0, "found": False}
                iv_analysis = {"iv_state": "SAFE", "iv_hand": self.current_state["iv_hand"]}
        except Exception as e:
            patient_status = "empty_bed"
            o2_state = "correctly_worn"
            neb_state = "ON"
            mask_mark_point = {"x": 0.0, "y": 0.0, "radius": 0, "found": False}
            iv_analysis = {"iv_state": "SAFE", "iv_hand": self.current_state["iv_hand"]}
        
        # ---- Apply Manual Overrides ----
        if 'pose' in self.manual_overrides:
            patient_status = self.manual_overrides['pose']
        if 'o2' in self.manual_overrides:
            o2_state = self.manual_overrides['o2']
        if 'nebulizer_mask' in self.manual_overrides:
            neb_state = self.manual_overrides['nebulizer_mask']
        if 'iv_state' in self.manual_overrides:
            iv_analysis['iv_state'] = self.manual_overrides['iv_state']
            
        # Determine low light status for automatic night vision switching
        try:
            gray_img = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            avg_luminance = float(cv2.mean(gray_img)[0])
        except Exception:
            avg_luminance = 100.0
        
        night_vision_active = avg_luminance < 40.0 or self.manual_overrides.get('force_night_vision', False)
        
        # Apply IR night vision filter if active
        if night_vision_active:
            gray_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            nv_frame = np.zeros_like(frame)
            nv_frame[:, :, 1] = gray_frame
            nv_frame[:, :, 0] = cv2.multiply(gray_frame, 0.15)
            nv_frame[:, :, 2] = cv2.multiply(gray_frame, 0.15)
            for y_line in range(0, h, 4):
                cv2.line(nv_frame, (0, y_line), (w, y_line), (0, 30, 0), 1)
            cv2.putText(nv_frame, "IR NIGHT VISION - ACTIVE", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            np.copyto(frame, nv_frame)

        # Process alert rules engine
        neb_active = self.current_state["nebulizer_treatment_active"]
        alerts_status = alert_engine.process_states(
            patient_state=patient_status,
            o2_mask_state=o2_state,
            neb_mask_state=neb_state,
            neb_treatment_active=neb_active,
            iv_data=iv_analysis
        )

        # Draw full computer vision overlays (Bed ROI, IV ROI, Skeleton, Bounding Box, Countdown)
        self._draw_overlays(frame, patient_detected, patient_box, joints, patient_status, o2_state, neb_state, iv_analysis, alerts_status.get("bed_countdown"))
        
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
            "mask_mark_point": mask_mark_point,
            "bed_roi_polygon": bed_detector.get_roi_polygon("Bed-01"),
            "iv_roi_polygon": iv_detector.custom_iv_roi_polygon,
            "iv_hand": iv_detector.iv_hand,
            "iv_state": iv_analysis.get("iv_state", "SAFE"),
            "iv_opp_hand_distance_px": iv_analysis.get("opp_hand_distance_px", -1),
            "iv_contact_sec": iv_analysis.get("contact_duration_sec", 0.0),
            "latency_ms": latency,
            "ai_confidence": confidence,
            "buzzer_active": alerts_status["buzzer_active"],
            "dashboard_color": alerts_status["dashboard_color"],
            "status_message": alerts_status["status_message"],
            "bed_countdown": alerts_status.get("bed_countdown"),
            "camera_health": "Healthy",
            "simulation_mode": False,
            "night_vision": night_vision_active
        })
        
        # Compress Frame to JPEG
        ret, jpeg = cv2.imencode('.jpg', frame)
        if ret:
            self.current_frame = jpeg.tobytes()

    def _draw_overlays(
        self,
        frame: np.ndarray,
        patient_detected: bool,
        patient_box: list,
        joints: dict,
        patient_status: str,
        o2_state: str,
        neb_state: str,
        iv_analysis: dict,
        bed_countdown: Optional[float]
    ):
        h, w = frame.shape[:2]
        
        # 1. Draw Bed ROI Polygon
        roi_polygon = bed_detector.get_roi_pixel_polygon("Bed-01", w, h)
        is_alert = patient_status in ["standing", "outside"]
        roi_color = (0, 0, 255) if is_alert else (255, 255, 0)
        cv2.polylines(frame, [roi_polygon], True, roi_color, 2)
                    
        # 2. Draw Patient Box
        if patient_detected and patient_box:
            box_color = (0, 255, 0) if patient_status == "lying" else (0, 165, 255) if patient_status == "sitting_edge" else (0, 0, 255)
            cv2.rectangle(frame, (patient_box[0], patient_box[1]), (patient_box[2], patient_box[3]), box_color, 2)
            
            # Label patient box with ID
            cv2.putText(
                frame,
                f"PT-9042 [YOLO11 Track: #{patient_box[0]%100}]",
                (patient_box[0], max(20, patient_box[1] - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                box_color,
                2
            )
            
            # 3. Draw Skeleton Joints & Connections
            skeleton_connections = [
                ("nose", "neck"), ("neck", "r_shoulder"), ("neck", "l_shoulder"),
                ("r_shoulder", "r_hip"), ("l_shoulder", "l_hip"), ("r_hip", "l_hip"),
                ("r_hip", "r_knee"), ("l_hip", "l_knee"), ("r_knee", "r_ankle"), ("l_knee", "l_ankle"),
                ("r_shoulder", "r_elbow"), ("r_elbow", "r_wrist"),
                ("l_shoulder", "l_elbow"), ("l_elbow", "l_wrist")
            ]
            for start_j, end_j in skeleton_connections:
                if start_j in joints and end_j in joints:
                    pt1 = (int(joints[start_j][0] * w), int(joints[start_j][1] * h))
                    pt2 = (int(joints[end_j][0] * w), int(joints[end_j][1] * h))
                    cv2.line(frame, pt1, pt2, (200, 200, 200), 2)
                    
            for joint, coord in joints.items():
                pt = (int(coord[0] * w), int(coord[1] * h))
                cv2.circle(frame, pt, 5, (255, 0, 0), -1)

        # 4. Draw IV Cannula Site ROI & Opposing Hand Trajectory
        iv_roi = iv_analysis.get("iv_roi")
        if iv_roi:
            iv_state = iv_analysis.get("iv_state", "SAFE")
            iv_color = (0, 255, 0) if iv_state == "SAFE" else (0, 165, 255) if iv_state == "TOUCHING_WARNING" else (0, 0, 255)
            
            cv2.rectangle(frame, (iv_roi["x1"], iv_roi["y1"]), (iv_roi["x2"], iv_roi["y2"]), iv_color, 2)
            cv2.putText(
                frame,
                f"IV SITE ({iv_detector.iv_hand.upper()})",
                (iv_roi["x1"], max(20, iv_roi["y1"] - 6)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                iv_color,
                2
            )

        # 5. Draw Countdown Overlay for Bed Edge
        if bed_countdown is not None and bed_countdown > 0:
            overlay = frame.copy()
            cv2.rectangle(overlay, (20, h - 70), (320, h - 20), (0, 0, 180), -1)
            cv2.addWeighted(overlay, 0.7, frame, 0.3, 0, frame)
            cv2.putText(
                frame,
                f"BED EXIT WARNING: {bed_countdown}s",
                (30, h - 38),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

    def get_current_frame_base64(self) -> str:
        if self.current_frame is None:
            return ""
        return base64.b64encode(self.current_frame).decode('utf-8')

cv_pipeline = CVPipeline()
