import cv2
import numpy as np
import time
import math
from typing import Dict, Tuple, Optional, List

class IVCannulaDetector:
    """
    IV Cannula Tampering & Removal Detection System.
    Monitors patient hand movement relative to the IV cannula site (wrist/forearm/palm)
    and evaluates grip posture, contact duration, and pulling motion vectors.
    """
    def __init__(self):
        # Configuration
        self.iv_hand = "left"  # 'left' or 'right' hand has the IV cannula
        self.iv_roi_margin = 0.12 # Margin around target wrist/forearm
        
        # Track history for motion vectors & temporal voting
        self.opposite_hand_history: List[Tuple[float, float, float]] = [] # (x, y, timestamp)
        self.iv_contact_start_time: Optional[float] = None
        self.grip_start_time: Optional[float] = None
        self.pull_vector_history: List[float] = [] # Magnitude of outward pulling vectors
        
        # State tracking
        self.current_iv_state = "SAFE" # SAFE, TOUCHING_WARNING, GRIPPING_ALERT, PULLING_CRITICAL, REMOVED_EMERGENCY
        self.state_confidence = 0.95
        
        # User defined manual IV ROI wireframe polygon [[x1, y1], [x2, y2], [x3, y3], [x4, y4]]
        self.custom_iv_roi_polygon: Optional[List[List[float]]] = [
            [0.20, 0.45], [0.35, 0.45], [0.35, 0.65], [0.20, 0.65]
        ]
        
        # Initialize MediaPipe Hands if available
        self.mp_hands = None
        self.hands_detector = None
        self._init_mediapipe_hands()

    def _init_mediapipe_hands(self):
        try:
            import mediapipe as mp
            self.mp_hands = mp.solutions.hands
            self.hands_detector = self.mp_hands.Hands(
                static_image_mode=False,
                max_num_hands=2,
                min_detection_confidence=0.5,
                min_tracking_confidence=0.5
            )
            print("MediaPipe Hands initialized for IV tampering detection.")
        except Exception as e:
            print(f"MediaPipe Hands initialization note: {e}. Hand tracking will run via pose & heuristic tracking.")

    def set_iv_hand(self, hand: str):
        """Configure which hand contains the IV cannula ('left' or 'right')."""
        if hand.lower() in ["left", "right"]:
            self.iv_hand = hand.lower()
            self.reset_state()

    def set_custom_iv_roi(self, polygon_coords: List[List[float]]):
        """Set manual user-defined IV ROI wireframe polygon."""
        if polygon_coords and len(polygon_coords) >= 3:
            self.custom_iv_roi_polygon = polygon_coords

    def reset_state(self):
        self.iv_contact_start_time = None
        self.grip_start_time = None
        self.opposite_hand_history.clear()
        self.pull_vector_history.clear()
        self.current_iv_state = "SAFE"

    def calculate_iv_roi(self, joints: Dict[str, Tuple[float, float]], img_w: int, img_h: int) -> Optional[Dict[str, int]]:
        """
        Calculates the IV ROI bounding box covering the back of palm, wrist, and lower forearm.
        Uses manual custom IV wireframe polygon if configured.
        """
        if self.custom_iv_roi_polygon:
            xs = [pt[0] * img_w for pt in self.custom_iv_roi_polygon]
            ys = [pt[1] * img_h for pt in self.custom_iv_roi_polygon]
            x1, y1 = int(min(xs)), int(min(ys))
            x2, y2 = int(max(xs)), int(max(ys))
            cx, cy = int(sum(xs) / len(xs)), int(sum(ys) / len(ys))
            return {"x1": x1, "y1": y1, "x2": x2, "y2": y2, "wrist_px": (cx, cy)}

        target_wrist_key = f"{self.iv_hand[0]}_wrist" if f"{self.iv_hand[0]}_wrist" in joints else None
        target_elbow_key = f"{self.iv_hand[0]}_elbow" if f"{self.iv_hand[0]}_elbow" in joints else None
        
        # Fallbacks using standard joint dictionary names
        if not target_wrist_key:
            target_wrist_key = "l_wrist" if self.iv_hand == "left" else "r_wrist"
        if not target_elbow_key:
            target_elbow_key = "l_elbow" if self.iv_hand == "left" else "r_elbow"
            
        wrist = joints.get(target_wrist_key)
        if not wrist or wrist == (0.0, 0.0):
            shoulder = joints.get("l_shoulder" if self.iv_hand == "left" else "r_shoulder")
            if not shoulder or shoulder == (0.0, 0.0):
                return None
            wrist = (shoulder[0] + (0.1 if self.iv_hand == "left" else -0.1), shoulder[1] + 0.2)

        elbow = joints.get(target_elbow_key, wrist)

        wx, wy = int(wrist[0] * img_w), int(wrist[1] * img_h)
        ex, ey = int(elbow[0] * img_w), int(elbow[1] * img_h)
        margin_px = int(self.iv_roi_margin * min(img_w, img_h))
        
        x1 = max(0, min(wx, ex) - margin_px)
        y1 = max(0, min(wy, ey) - margin_px)
        x2 = min(img_w, max(wx, ex) + margin_px)
        y2 = min(img_h, max(wy, ey) + margin_px)
        
        return {"x1": x1, "y1": y1, "x2": x2, "y2": y2, "wrist_px": (wx, wy)}

    def detect_tampering(
        self,
        frame: np.ndarray,
        joints: Dict[str, Tuple[float, float]],
        patient_status: str = "lying"
    ) -> Dict:
        """
        Analyzes hand locations and finger postures to detect IV tampering & removal attempts.
        Returns state dictionary with alert level, confidence, distance, and ROI.
        """
        now = time.time()
        h, w = frame.shape[:2]
        
        # Determine opposite hand keypoint
        opp_hand = "right" if self.iv_hand == "left" else "left"
        opp_wrist_key = "r_wrist" if opp_hand == "right" else "l_wrist"
        opp_elbow_key = "r_elbow" if opp_hand == "right" else "l_elbow"
        
        opp_wrist = joints.get(opp_wrist_key)
        
        iv_roi = self.calculate_iv_roi(joints, w, h)
        if not iv_roi or not opp_wrist or opp_wrist == (0.0, 0.0):
            # Target or opposite hand not clearly visible
            return {
                "iv_state": self.current_iv_state,
                "iv_hand": self.iv_hand,
                "opp_hand_distance_px": -1,
                "contact_duration_sec": 0.0,
                "iv_roi": iv_roi,
                "is_gripping": False,
                "pull_vector_mag": 0.0
            }
            
        opp_wx, opp_wy = int(opp_wrist[0] * w), int(opp_wrist[1] * h)
        self.opposite_hand_history.append((opp_wx, opp_wy, now))
        
        # Maintain 2-second motion history window
        self.opposite_hand_history = [pt for pt in self.opposite_hand_history if now - pt[2] <= 2.0]
        
        # Calculate distance between opposite hand and IV site wrist
        wx, wy = iv_roi["wrist_px"]
        dist_px = math.hypot(opp_wx - wx, opp_wy - wy)
        
        # Check if opposite hand is inside IV ROI
        is_inside_roi = (iv_roi["x1"] <= opp_wx <= iv_roi["x2"]) and (iv_roi["y1"] <= opp_wy <= iv_roi["y2"])
        
        # --- MediaPipe Fine Finger Posture Check (Grip & Pinch Detection) ---
        is_gripping = False
        is_pinching = False
        
        if self.hands_detector is not None:
            try:
                rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                results = self.hands_detector.process(rgb_frame)
                if results.multi_hand_landmarks:
                    for hand_landmarks in results.multi_hand_landmarks:
                        # Extract Thumb Tip (4) and Index Tip (8)
                        thumb_tip = hand_landmarks.landmark[4]
                        index_tip = hand_landmarks.landmark[8]
                        wrist_lm = hand_landmarks.landmark[0]
                        
                        # Distance between thumb and index tip (pinch check)
                        pinch_dist = math.hypot(thumb_tip.x - index_tip.x, thumb_tip.y - index_tip.y)
                        if pinch_dist < 0.06:
                            is_pinching = True
                            
                        # Check grip posture (finger tips close to palm center)
                        middle_tip = hand_landmarks.landmark[12]
                        ring_tip = hand_landmarks.landmark[16]
                        pinky_tip = hand_landmarks.landmark[20]
                        avg_finger_dist = (
                            math.hypot(index_tip.x - wrist_lm.x, index_tip.y - wrist_lm.y) +
                            math.hypot(middle_tip.x - wrist_lm.x, middle_tip.y - wrist_lm.y) +
                            math.hypot(ring_tip.x - wrist_lm.x, ring_tip.y - wrist_lm.y) +
                            math.hypot(pinky_tip.x - wrist_lm.x, pinky_tip.y - wrist_lm.y)
                        ) / 4.0
                        
                        if avg_finger_dist < 0.22:
                            is_gripping = True
            except Exception as e:
                pass
                
        # --- Motion Trajectory Vector (Pulling Detection) ---
        pull_vector_mag = 0.0
        if len(self.opposite_hand_history) >= 5:
            start_pt = self.opposite_hand_history[0]
            end_pt = self.opposite_hand_history[-1]
            dt = end_pt[2] - start_pt[2]
            if dt > 0.2:
                # Vector direction away from IV site
                dx = end_pt[0] - wx
                dy = end_pt[1] - wy
                speed = math.hypot(end_pt[0] - start_pt[0], end_pt[1] - start_pt[1]) / dt
                
                # If hand is moving away from IV site at high velocity after contact
                dist_change = math.hypot(end_pt[0] - wx, end_pt[1] - wy) - math.hypot(start_pt[0] - wx, start_pt[1] - wy)
                if dist_change > 30 and speed > 150:
                    pull_vector_mag = speed
                    self.pull_vector_history.append(pull_vector_mag)
                    if len(self.pull_vector_history) > 10:
                        self.pull_vector_history.pop(0)

        # --- Rule-Based State Machine Evaluation ---
        contact_duration = 0.0
        
        if is_inside_roi or dist_px < 65:
            if self.iv_contact_start_time is None:
                self.iv_contact_start_time = now
            contact_duration = now - self.iv_contact_start_time
        else:
            # Opposite hand left IV ROI
            self.iv_contact_start_time = None
            contact_duration = 0.0

        # Disregard benign movements if sleeping or stretching with brief crossing
        is_benign = (patient_status == "sleeping" and contact_duration < 1.0) or (dist_px > 120)

        # State Decision Rules
        if is_benign:
            self.current_iv_state = "SAFE"
            self.state_confidence = 0.95
        elif pull_vector_mag > 200 and contact_duration > 0.5:
            # Level 3: Pulling motion away from insertion site -> Critical Alert
            self.current_iv_state = "PULLING_CRITICAL"
            self.state_confidence = 0.98
        elif (is_gripping or is_pinching) and contact_duration > 1.0:
            # Level 2: Gripping or pinching IV site -> High Alert
            self.current_iv_state = "GRIPPING_ALERT"
            self.state_confidence = 0.92
        elif contact_duration > 2.0:
            # Level 1: Opposite hand touching IV ROI > 2s -> Warning
            self.current_iv_state = "TOUCHING_WARNING"
            self.state_confidence = 0.88
        else:
            self.current_iv_state = "SAFE"
            self.state_confidence = 0.95

        return {
            "iv_state": self.current_iv_state,
            "iv_hand": self.iv_hand,
            "opp_hand_distance_px": int(dist_px),
            "contact_duration_sec": round(contact_duration, 1),
            "iv_roi": iv_roi,
            "is_gripping": is_gripping or is_pinching,
            "pull_vector_mag": round(pull_vector_mag, 1),
            "confidence": self.state_confidence
        }

iv_detector = IVCannulaDetector()
