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
            return "lying" # default fallback
            
        try:
            # Get Bed ROI coordinates (normalized 0-1)
            roi = bed_detector.get_roi_polygon(bed_id)
            roi_xs = [pt[0] for pt in roi]
            roi_ys = [pt[1] for pt in roi]
            
            bed_left, bed_right = min(roi_xs), max(roi_xs)
            bed_top, bed_bottom = min(roi_ys), max(roi_ys)
            
            # Key joints
            nose = joints["nose"]
            if "nose" in joints and joints["nose"] != (0.0, 0.0):
                self.head_history.append(joints["nose"])
                if len(self.head_history) > 60:
                    self.head_history.pop(0)
            neck = joints["neck"]
            l_hip, r_hip = joints["l_hip"], joints["r_hip"]
            l_ankle, r_ankle = joints["l_ankle"], joints["r_ankle"]
            
            hip_center = ((l_hip[0] + r_hip[0]) / 2, (l_hip[1] + r_hip[1]) / 2)
            ankle_center = ((l_ankle[0] + r_ankle[0]) / 2, (l_ankle[1] + r_ankle[1]) / 2)
            
            # Check how much of the body is outside the Bed ROI
            core_joints = [joints["nose"], joints["neck"], l_hip, r_hip, joints["l_knee"], joints["r_knee"]]
            joints_inside = 0
            for jx, jy in core_joints:
                # If a keypoint is not detected (0.0, 0.0), skip it
                if jx == 0 and jy == 0:
                    continue
                if bed_left <= jx <= bed_right and bed_top <= jy <= bed_bottom:
                    joints_inside += 1
                    
            inside_ratio = joints_inside / len(core_joints)
            
            # 1. OUTSIDE BED (If more than 70% of the body is outside the bed ROI, i.e. inside_ratio < 0.3)
            if inside_ratio < 0.3:
                return "outside"
                
            # Compute trunk/spine angle relative to vertical (y-axis)
            dx = hip_center[0] - neck[0]
            dy = hip_center[1] - neck[1]
            
            if dx == 0:
                dx = 0.001
                
            angle_rad = math.atan2(abs(dx), abs(dy))
            angle_deg = math.degrees(angle_rad) # 0 is vertical, 90 is horizontal
            
            # 2. STANDING (Vertical torso, feet firmly on the ground below the bed)
            if angle_deg < 25 and ankle_center[1] > bed_bottom - 0.05:
                if inside_ratio < 0.6:
                    return "standing"
            
            # 3. SITTING AT THE EDGE OF THE BED
            is_near_horizontal_edge = (abs(hip_center[1] - bed_bottom) < 0.15) or (abs(hip_center[1] - bed_top) < 0.15)
            is_near_vertical_edge = (abs(hip_center[0] - bed_left) < 0.15) or (abs(hip_center[0] - bed_right) < 0.15)
            
            if angle_deg < 50:
                if is_near_horizontal_edge or is_near_vertical_edge or inside_ratio < 0.8:
                    return "sitting_edge"
                    
            # 4. SITTING
            if angle_deg < 45:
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
