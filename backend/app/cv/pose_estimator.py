import cv2
import numpy as np
import math
from .bed_detector import bed_detector

class PoseEstimator:
    def __init__(self):
        self.pose_model = None
        self._init_yolo_pose()
        self.head_history = []

    def _init_yolo_pose(self):
        try:
            from ultralytics import YOLO
            # Load YOLOv8 Pose model (lightweight, automatically downloaded)
            self.pose_model = YOLO("yolov8n-pose.pt")
            print("YOLOv8 Pose model initialized successfully.")
        except Exception as e:
            print(f"Failed to initialize YOLOv8 Pose: {e}.")

    def estimate_pose_from_yolo(self, results) -> dict:
        """
        Extracts pose keypoints from YOLO Pose model results.
        Returns a dictionary of normalized (x, y) joint coordinates.
        """
        if not results:
            return {}
            
        try:
            for result in results:
                if result.keypoints is None or len(result.keypoints.xyn) == 0:
                    continue
                
                # Get first person keypoints (normalized coordinates xyn)
                # Keypoints is a tensor of shape (N, 17, 2)
                xyn = result.keypoints.xyn[0].cpu().numpy()
                
                # Check if we have keypoints detected (non-zero coordinate values)
                if np.sum(xyn) == 0:
                    continue
                
                # COCO Keypoint indexes:
                # 0: nose, 5: l_shoulder, 6: r_shoulder, 11: l_hip, 12: r_hip, 13: l_knee, 14: r_knee, 15: l_ankle, 16: r_ankle
                joints = {
                    "nose": (float(xyn[0][0]), float(xyn[0][1])),
                    "neck": (float((xyn[5][0] + xyn[6][0]) / 2), float((xyn[5][1] + xyn[6][1]) / 2)),
                    "l_shoulder": (float(xyn[5][0]), float(xyn[5][1])),
                    "r_shoulder": (float(xyn[6][0]), float(xyn[6][1])),
                    "l_hip": (float(xyn[11][0]), float(xyn[11][1])),
                    "r_hip": (float(xyn[12][0]), float(xyn[12][1])),
                    "l_knee": (float(xyn[13][0]), float(xyn[13][1])),
                    "r_knee": (float(xyn[14][0]), float(xyn[14][1])),
                    "l_ankle": (float(xyn[15][0]), float(xyn[15][1])),
                    "r_ankle": (float(xyn[16][0]), float(xyn[16][1])),
                }
                return joints
        except Exception as e:
            print(f"Error in YOLO Pose extraction: {e}")
            
        return {}

    def classify_pose_state(self, joints: dict, bed_id: str) -> str:
        """
        Classifies patient state based on skeleton joint coordinates and Bed ROI.
        Returns one of: lying, sitting, sitting_edge, standing, outside
        """
        if not joints:
            return "lying"
            
        try:
            # Get Bed ROI polygon (normalized 0-1 coords)
            roi_norm = bed_detector.get_roi_polygon(bed_id)
            roi_poly_np = np.array(roi_norm, dtype=np.float32)
            
            def is_pt_in_bed_poly(pt: tuple) -> bool:
                if pt[0] <= 0 or pt[1] <= 0:
                    return False
                return cv2.pointPolygonTest(roi_poly_np, (float(pt[0]), float(pt[1])), False) >= 0

            # Key joints
            nose = joints.get("nose", (0.0, 0.0))
            neck = joints.get("neck", (0.0, 0.0))
            l_hip, r_hip = joints.get("l_hip", (0.0, 0.0)), joints.get("r_hip", (0.0, 0.0))
            l_knee, r_knee = joints.get("l_knee", (0.0, 0.0)), joints.get("r_knee", (0.0, 0.0))
            l_ankle, r_ankle = joints.get("l_ankle", (0.0, 0.0)), joints.get("r_ankle", (0.0, 0.0))
            
            if "nose" in joints and joints["nose"] != (0.0, 0.0):
                self.head_history.append(joints["nose"])
                if len(self.head_history) > 60:
                    self.head_history.pop(0)

            hip_center = ((l_hip[0] + r_hip[0]) / 2, (l_hip[1] + r_hip[1]) / 2)
            ankle_center = ((l_ankle[0] + r_ankle[0]) / 2, (l_ankle[1] + r_ankle[1]) / 2)
            
            # Check all detected non-zero joints
            all_joints = [nose, neck, l_hip, r_hip, l_knee, r_knee, l_ankle, r_ankle]
            valid_joints = [pt for pt in all_joints if pt[0] > 0 and pt[1] > 0]
            
            if not valid_joints:
                return "lying"
                
            joints_inside = sum(1 for pt in valid_joints if is_pt_in_bed_poly(pt))
            inside_ratio = joints_inside / len(valid_joints)
            
            # Check ankle / leg position relative to exact bed boundary polygon
            l_ankle_valid = (l_ankle[0] > 0 and l_ankle[1] > 0)
            r_ankle_valid = (r_ankle[0] > 0 and r_ankle[1] > 0)
            
            l_ankle_outside = l_ankle_valid and not is_pt_in_bed_poly(l_ankle)
            r_ankle_outside = r_ankle_valid and not is_pt_in_bed_poly(r_ankle)
            leg_outside = l_ankle_outside or r_ankle_outside
            
            hip_inside = is_pt_in_bed_poly(hip_center) if (hip_center[0] > 0 and hip_center[1] > 0) else True

            # 1. OUTSIDE BED (If hips are outside bed ROI AND inside_ratio < 0.4)
            if not hip_inside and inside_ratio < 0.4:
                return "outside"
                
            # Compute trunk/spine angle relative to vertical (y-axis)
            dx = hip_center[0] - neck[0]
            dy = hip_center[1] - neck[1]
            if dx == 0:
                dx = 0.001
            angle_rad = math.atan2(abs(dx), abs(dy))
            angle_deg = math.degrees(angle_rad) # 0 is vertical, 90 is horizontal
            
            # 2. STANDING (Vertical torso, feet outside bed ROI)
            if angle_deg < 30 and leg_outside and not hip_inside:
                return "standing"
            
            # 3. LEG OUT / SITTING AT EDGE (Leg outside bed boundary or hips near boundary while sitting)
            if leg_outside or (not hip_inside and angle_deg < 60):
                if angle_deg < 65:
                    return "sitting_edge"
                    
            # 4. SITTING (Inside bed ROI with upright posture)
            if angle_deg < 45 and inside_ratio >= 0.5:
                return "sitting"
                
            # 5. LYING ON THE BED / SLEEPING
            if len(self.head_history) >= 20:
                xs = [pt[0] for pt in self.head_history]
                ys = [pt[1] for pt in self.head_history]
                total_variance = float(np.var(xs) + np.var(ys))
                if total_variance < 0.00005:
                    return "sleeping"
            return "lying"
            
        except Exception as e:
            print(f"Error in pose classification: {e}")
            return "lying"

pose_estimator = PoseEstimator()
