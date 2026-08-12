import cv2
import numpy as np
import time
from typing import Dict, Tuple, Optional

class MaskDetector:
    """
    High-Precision Green Oxygen & Nebulizer Mask Detection.
    Evaluates vertical and horizontal alignment relative to nose/mouth landmarks
    to distinguish correctly worn masks from masks pulled down to neck/chest.
    """
    def __init__(self):
        self.custom_yolo_model = None
        self.mask_absent_start_time: Optional[float] = None
        self.last_mask_mark_point: Optional[Dict] = None

    def detect_masks(
        self,
        frame: np.ndarray,
        face_landmarks: Dict[str, Tuple[float, float]] = None,
        simulator_state: Dict = None
    ) -> Tuple[str, str, Dict]:
        """
        Detects oxygen mask and nebulizer mask states.
        Returns:
            oxygen_mask_state (str: correctly_worn, hanging_neck, partially_removed, removed)
            nebulizer_mask_state (str: ON, OFF)
            mask_mark_point (dict: {x, y, radius, found, label})
        """
        if simulator_state:
            return (
                simulator_state.get("oxygen_mask_state", "correctly_worn"),
                simulator_state.get("nebulizer_mask_state", "ON"),
                {"x": 0.5, "y": 0.3, "radius": 20, "found": True, "label": "O2 MASK MARK POINT"}
            )
            
        h, w = frame.shape[:2]
        oxygen_state = "removed"
        nebulizer_state = "OFF"
        mark_point = {"x": 0.0, "y": 0.0, "radius": 0, "found": False, "label": "O2 MASK ABSENT"}
        
        try:
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            
            # HSV range covering translucent turquoise / cyan-green and standard medical green oxygen masks
            lower_turquoise_green = np.array([30, 25, 30])
            upper_turquoise_green = np.array([105, 255, 255])
            
            green_mask = cv2.inRange(hsv, lower_turquoise_green, upper_turquoise_green)
            
            # Morphological filter
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
            green_mask = cv2.morphologyEx(green_mask, cv2.MORPH_OPEN, kernel)
            green_mask = cv2.morphologyEx(green_mask, cv2.MORPH_CLOSE, kernel)
            
            contours, _ = cv2.findContours(green_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            best_contour = None
            max_area = 0
            
            for cnt in contours:
                area = cv2.contourArea(cnt)
                if area > 350: # Filter noise
                    if area > max_area:
                        max_area = area
                        best_contour = cnt
                        
            if best_contour is not None:
                (cx, cy), radius = cv2.minEnclosingCircle(best_contour)
                mark_point = {
                    "x": float(cx / w),
                    "y": float(cy / h),
                    "radius": int(radius),
                    "found": True,
                    "label": "O2 MASK MARK POINT"
                }
                
                # Check nose landmark for face alignment
                nose = face_landmarks.get("nose") if face_landmarks else None
                
                if nose and nose != (0.0, 0.0):
                    nx, ny = nose[0] * w, nose[1] * h
                    
                    dx = abs(cx - nx)
                    dy = cy - ny # Positive if mask is below nose (towards neck/chest)
                    
                    # Strict face alignment thresholds:
                    # Correctly worn: mask is centered near nose/mouth (dy between -20px and +45px, dx < 40px)
                    if -30 <= dy <= 45 and dx <= 45:
                        oxygen_state = "correctly_worn"
                        nebulizer_state = "ON"
                    elif dy > 45:
                        # Mask is hanging down at neck or upper chest level (as seen in photo)
                        oxygen_state = "hanging_neck"
                        nebulizer_state = "OFF"
                    else:
                        # Mask shifted sideways
                        oxygen_state = "partially_removed"
                        nebulizer_state = "OFF"
                else:
                    # Nose not clearly visible in frame - evaluate normalized height ratio
                    if (cy / h) > 0.65: # Mask is low in frame (chest/neck level)
                        oxygen_state = "hanging_neck"
                        nebulizer_state = "OFF"
                    else:
                        oxygen_state = "correctly_worn"
                        nebulizer_state = "ON"
            else:
                oxygen_state = "removed"
                nebulizer_state = "OFF"

        except Exception as e:
            print(f"Error in mask detection: {e}")
            oxygen_state = "removed"
            nebulizer_state = "OFF"
            
        return oxygen_state, nebulizer_state, mark_point

mask_detector = MaskDetector()
