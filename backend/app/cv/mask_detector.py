import cv2
import numpy as np

class MaskDetector:
    def __init__(self):
        self.custom_yolo_model = None
        # In a real environment, we would load a custom-trained weights file
        # self._load_custom_model("models/mask_detection_yolov8.pt")

    def _load_custom_model(self, model_path: str):
        try:
            from ultralytics import YOLO
            self.custom_yolo_model = YOLO(model_path)
            print("Custom Mask Detection YOLO model loaded successfully.")
        except Exception as e:
            print(f"Could not load custom mask YOLO model: {e}")

    def detect_masks(self, frame, face_landmarks: dict = None, simulator_state: dict = None) -> tuple[str, str]:
        """
        Detects oxygen mask and nebulizer mask states.
        Returns:
            oxygen_mask_state (str: correctly_worn, partially_removed, removed, hanging_neck)
            nebulizer_mask_state (str: ON, OFF)
        """
        # If we are in simulation mode or have simulator state provided, rely on it
        if simulator_state:
            return simulator_state.get("oxygen_mask_state", "correctly_worn"), simulator_state.get("nebulizer_mask_state", "ON")
            
        # Fallback Heuristics when running on a live webcam/video
        # In a full production system, we run YOLO or a FaceMesh overlay to check for mask containment
        oxygen_state = "correctly_worn"
        nebulizer_state = "ON"
        
        if self.custom_yolo_model:
            try:
                results = self.custom_yolo_model(frame, verbose=False)
                # Parse classes: 0: correct_o2, 1: partial_o2, 2: removed_o2, 3: neck_o2, 4: neb_on, 5: neb_off
                o2_detected = None
                neb_detected = None
                
                for result in results:
                    for box in result.boxes:
                        cls_id = int(box.cls[0])
                        conf = float(box.conf[0])
                        if conf > 0.5:
                            cls_name = result.names[cls_id]
                            if "o2" in cls_name or "oxygen" in cls_name:
                                o2_detected = cls_name
                            elif "neb" in cls_name or "nebulizer" in cls_name:
                                neb_detected = cls_name
                                
                if o2_detected:
                    oxygen_state = o2_detected
                if neb_detected:
                    nebulizer_state = "ON" if "on" in neb_detected else "OFF"
            except Exception as e:
                print(f"Error running custom mask YOLO: {e}")
                
        elif face_landmarks:
            # MediaPipe FaceMesh/Pose face keypoints heuristic
            # We check color distribution (e.g. green hue for oxygen mask, white/gray for nebulizer)
            # in the bounding box surrounding the mouth/nose.
            try:
                nose = face_landmarks.get("nose")
                neck = face_landmarks.get("neck")
                
                if nose and neck:
                    # Let's crop a small region around the nose in BGR
                    h, w = frame.shape[:2]
                    ny = int(nose[1] * h)
                    nx = int(nose[0] * w)
                    
                    # Define a patch around the mouth (just below nose).
                    # Increase patch_size if mask is large or camera is far away.
                    patch_size = 50
                    y1, y2 = max(0, ny - 10), min(h, ny + patch_size)
                    x1, x2 = max(0, nx - patch_size), min(w, nx + patch_size)
                    
                    if y2 > y1 and x2 > x1:
                        mouth_patch = frame[y1:y2, x1:x2]
                        hsv = cv2.cvtColor(mouth_patch, cv2.COLOR_BGR2HSV)
                        
                        # Oxygen mask: typical medical green color
                        # Define green range in HSV
                        lower_green = np.array([35, 40, 40])
                        upper_green = np.array([85, 255, 255])
                        green_mask = cv2.inRange(hsv, lower_green, upper_green)
                        green_pixels = cv2.countNonZero(green_mask)
                        total_pixels = mouth_patch.shape[0] * mouth_patch.shape[1]
                        green_ratio = green_pixels / total_pixels
                        
                        # Nebulizer mask: typically white translucent plastic
                        # Define white range (high value, low saturation)
                        lower_white = np.array([0, 0, 180])
                        upper_white = np.array([180, 50, 255])
                        white_mask = cv2.inRange(hsv, lower_white, upper_white)
                        white_pixels = cv2.countNonZero(white_mask)
                        white_ratio = white_pixels / total_pixels
                        
                        # Heuristics based on ratios
                        if green_ratio > 0.15:
                            oxygen_state = "correctly_worn"
                        elif white_ratio > 0.2:
                            nebulizer_state = "ON"
                        else:
                            # If no green or white detected on mouth patch, mask might be removed or hanging
                            # Let's check neck patch for hanging green
                            neck_y = int(neck[1] * h)
                            neck_x = int(neck[0] * w)
                            ny1, ny2 = max(0, neck_y - 20), min(h, neck_y + 20)
                            nx1, nx2 = max(0, neck_x - 30), min(w, neck_x + 30)
                            
                            if ny2 > ny1 and nx2 > nx1:
                                neck_patch = frame[ny1:ny2, nx1:nx2]
                                nhsv = cv2.cvtColor(neck_patch, cv2.COLOR_BGR2HSV)
                                ngreen_mask = cv2.inRange(nhsv, lower_green, upper_green)
                                ngreen_pixels = cv2.countNonZero(ngreen_mask)
                                ntotal_pixels = neck_patch.shape[0] * neck_patch.shape[1]
                                
                                if ngreen_pixels / ntotal_pixels > 0.15:
                                    oxygen_state = "hanging_neck"
                                else:
                                    oxygen_state = "removed"
                                    nebulizer_state = "OFF"
            except Exception as e:
                print(f"Error in face-patch mask heuristics: {e}")
                
        return oxygen_state, nebulizer_state

mask_detector = MaskDetector()
