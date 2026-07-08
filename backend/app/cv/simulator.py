import cv2
import numpy as np
import time
import math

class PatientSimulator:
    def __init__(self):
        # Simulation States
        self.states = ["sleeping", "lying", "sitting", "sitting_edge", "standing", "outside"]
        self.current_state_idx = 1  # Start at "lying"
        self.state_lock = False  # If True, user control overrides auto-progression
        
        # Current States
        self.state = "lying"
        self.oxygen_mask_state = "correctly_worn" # correctly_worn, partially_removed, removed, hanging_neck
        self.nebulizer_mask_state = "ON"           # ON, OFF
        self.nebulizer_treatment_active = True
        self.lights_off = False
        
        # Target FPS & Time Tracking
        self.fps = 20
        self.frame_count = 0
        self.last_state_change = time.time()
        self.state_duration = 15.0 # seconds before auto-transitioning
        
        # Dimensions
        self.width = 640
        self.height = 480
        
        # Bed ROI (Normalized polygon coordinates scaled to width/height)
        # Bounded by: Left=150, Top=120, Right=490, Bottom=380
        self.bed_left = 160
        self.bed_top = 130
        self.bed_right = 480
        self.bed_bottom = 360
        
        # Current skeleton coordinates (will morph towards target coordinates)
        self.joint_coords = self._get_target_joints("lying")
        self.target_joint_coords = self._get_target_joints("lying")
        
        # Interpolation speed (smooth movement)
        self.lerp_factor = 0.1

    def set_state(self, state: str):
        if state in self.states:
            self.state = state
            self.target_joint_coords = self._get_target_joints(state)
            self.state_lock = True
            self.last_state_change = time.time()

    def set_mask_state(self, oxygen: str = None, nebulizer: str = None, treatment: bool = None, lights_off: bool = None):
        if oxygen is not None:
            self.oxygen_mask_state = oxygen
            self.state_lock = True
        if nebulizer is not None:
            self.nebulizer_mask_state = nebulizer
            self.state_lock = True
        if treatment is not None:
            self.nebulizer_treatment_active = treatment
        if lights_off is not None:
            self.lights_off = lights_off

    def reset_auto_mode(self):
        self.state_lock = False
        self.last_state_change = time.time()

    def _get_target_joints(self, state: str) -> dict:
        # Returns coordinates for joints: nose, neck, shoulders, hips, knees, ankles
        # Bed center is roughly (320, 245)
        joints = {}
        if state == "sleeping":
            joints = {
                "nose": (210, 245),
                "neck": (240, 245),
                "r_shoulder": (240, 225),
                "l_shoulder": (240, 265),
                "r_hip": (355, 230),
                "l_hip": (355, 260),
                "r_knee": (415, 235),
                "l_knee": (415, 255),
                "r_ankle": (465, 240),
                "l_ankle": (465, 250),
            }
        elif state == "lying":
            joints = {
                "nose": (220, 240),
                "neck": (250, 240),
                "r_shoulder": (250, 220),
                "l_shoulder": (250, 260),
                "r_hip": (360, 225),
                "l_hip": (360, 255),
                "r_knee": (420, 230),
                "l_knee": (420, 250),
                "r_ankle": (470, 235),
                "l_ankle": (470, 245),
            }
        elif state == "sitting":
            joints = {
                "nose": (270, 160),
                "neck": (270, 190),
                "r_shoulder": (270, 175),
                "l_shoulder": (270, 205),
                "r_hip": (320, 230),
                "l_hip": (320, 260),
                "r_knee": (390, 235),
                "l_knee": (390, 255),
                "r_ankle": (460, 240),
                "l_ankle": (460, 250),
            }
        elif state == "sitting_edge":
            joints = {
                "nose": (300, 170),
                "neck": (300, 200),
                "r_shoulder": (285, 200),
                "l_shoulder": (315, 200),
                "r_hip": (290, 270),
                "l_hip": (320, 270),
                "r_knee": (290, 340),  # near bed edge (y=360)
                "l_knee": (320, 340),
                "r_ankle": (290, 390), # feet hanging off bed
                "l_ankle": (320, 390),
            }
        elif state == "standing":
            joints = {
                "nose": (310, 200),
                "neck": (310, 230),
                "r_shoulder": (295, 230),
                "l_shoulder": (325, 230),
                "r_hip": (300, 300),
                "l_hip": (320, 300),
                "r_knee": (300, 370),
                "l_knee": (320, 370),
                "r_ankle": (300, 440), # clearly on ground
                "l_ankle": (320, 440),
            }
        elif state == "outside":
            # Shifted far left outside bed ROI
            joints = {
                "nose": (100, 220),
                "neck": (100, 250),
                "r_shoulder": (85, 250),
                "l_shoulder": (115, 250),
                "r_hip": (90, 320),
                "l_hip": (110, 320),
                "r_knee": (90, 380),
                "l_knee": (110, 380),
                "r_ankle": (90, 440),
                "l_ankle": (110, 440),
            }
        return joints

    def _update_joints(self):
        # Linearly interpolate towards target to make transitions look smooth & biological
        for key in self.joint_coords:
            cx, cy = self.joint_coords[key]
            tx, ty = self.target_joint_coords[key]
            
            # Add small breathing movement
            breathing = 0
            if key in ["nose", "neck", "r_shoulder", "l_shoulder"] and self.state in ["lying", "sleeping"]:
                speed = 1.0 if self.state == "sleeping" else 2.0
                breathing = math.sin(time.time() * speed) * 1.0
                
            self.joint_coords[key] = (
                cx + (tx - cx) * self.lerp_factor,
                cy + (ty - cy) * self.lerp_factor + breathing
            )

    def _auto_progress_states(self):
        if self.state_lock:
            return
        
        now = time.time()
        if now - self.last_state_change > self.state_duration:
            # Move to next state
            self.current_state_idx = (self.current_state_idx + 1) % len(self.states)
            self.state = self.states[self.current_state_idx]
            self.target_joint_coords = self._get_target_joints(self.state)
            self.last_state_change = now
            
            # Randomly toggle mask states in auto mode to test alerts
            if self.state in ["lying", "sleeping"]:
                self.oxygen_mask_state = "correctly_worn"
                self.nebulizer_mask_state = "ON"
            elif self.state == "sitting_edge":
                self.oxygen_mask_state = "partially_removed"
            elif self.state == "standing":
                self.oxygen_mask_state = "removed"
                self.nebulizer_mask_state = "OFF"

    def generate_frame(self) -> tuple:
        self.frame_count += 1
        self._auto_progress_states()
        self._update_joints()
        
        # Create dark medical grid background
        frame = np.zeros((self.height, self.width, 3), dtype=np.uint8)
        frame[:, :] = (20, 24, 28) # deep gray/blue background
        
        # Draw techy grid lines
        grid_size = 40
        for x in range(0, self.width, grid_size):
            cv2.line(frame, (x, 0), (x, self.height), (28, 34, 40), 1)
        for y in range(0, self.height, grid_size):
            cv2.line(frame, (0, y), (self.width, y), (28, 34, 40), 1)
            
        # Draw Bed Structure (ROI background)
        # bed borders
        cv2.rectangle(frame, (self.bed_left, self.bed_top), (self.bed_right, self.bed_bottom), (45, 55, 72), 2)
        # pillow
        cv2.rectangle(frame, (self.bed_left + 15, self.bed_top + 40), (self.bed_left + 50, self.bed_bottom - 40), (74, 85, 104), -1)
        # bed sheets (lines)
        for sheet_y in range(self.bed_top + 10, self.bed_bottom, 30):
            cv2.line(frame, (self.bed_left + 80, sheet_y), (self.bed_right - 20, sheet_y), (40, 50, 60), 1)
            
        # Draw Bed ROI border (neon cyan when safe, pulse red if alert)
        is_alert = self.state in ["standing", "outside"]
        roi_color = (0, 0, 255) if is_alert else (255, 255, 0) # BGR (Cyan: 255,255,0 or Red: 0,0,255)
        # Pulse effect
        if is_alert:
            pulse = int(127 + 128 * math.sin(time.time() * 8))
            roi_color = (0, 0, pulse)
            
        cv2.rectangle(frame, (self.bed_left, self.bed_top), (self.bed_right, self.bed_bottom), roi_color, 2)
        
        # Calculate bounding box of person based on joints
        xs = [int(pt[0]) for pt in self.joint_coords.values()]
        ys = [int(pt[1]) for pt in self.joint_coords.values()]
        x1, y1 = max(0, min(xs) - 25), max(0, min(ys) - 25)
        x2, y2 = min(self.width, max(xs) + 25), min(self.height, max(ys) + 25)
        
        # Draw Bounding Box (YOLO simulation)
        box_color = (0, 255, 0) # Green by default
        if self.state == "sitting_edge":
            box_color = (0, 165, 255) # Orange warning
        elif self.state in ["standing", "outside"]:
            box_color = (0, 0, 255) # Red danger
            
        cv2.rectangle(frame, (x1, y1), (x2, y2), box_color, 2)
        
        # Draw Skeleton (MediaPipe Pose simulation)
        skeleton_connections = [
            ("nose", "neck"), ("neck", "r_shoulder"), ("neck", "l_shoulder"),
            ("r_shoulder", "r_hip"), ("l_shoulder", "l_hip"), ("r_hip", "l_hip"),
            ("r_hip", "r_knee"), ("l_hip", "l_knee"), ("r_knee", "r_ankle"), ("l_knee", "l_ankle")
        ]
        
        # Draw connections
        for start_joint, end_joint in skeleton_connections:
            pt1 = (int(self.joint_coords[start_joint][0]), int(self.joint_coords[start_joint][1]))
            pt2 = (int(self.joint_coords[end_joint][0]), int(self.joint_coords[end_joint][1]))
            cv2.line(frame, pt1, pt2, (200, 200, 200), 2)
            
        # Draw joint nodes
        for joint, coord in self.joint_coords.items():
            color = (255, 0, 0) # Default joint color: Blue
            if joint == "nose":
                color = (0, 255, 255) # Yellow head node
            cv2.circle(frame, (int(coord[0]), int(coord[1])), 5, color, -1)
            
        # Draw facial mask simulation details (colored indicator near head node)
        nose_x, nose_y = int(self.joint_coords["nose"][0]), int(self.joint_coords["nose"][1])
        
        # Draw head circle
        cv2.circle(frame, (nose_x, nose_y), 15, (100, 100, 100), 1)
        
        # Draw mask indicator lines/circles on face
        if self.oxygen_mask_state == "correctly_worn":
            # Mask over nose/mouth (Green)
            cv2.ellipse(frame, (nose_x, nose_y + 4), (10, 7), 0, 0, 180, (0, 255, 0), -1)
            cv2.ellipse(frame, (nose_x, nose_y + 4), (10, 7), 0, 0, 180, (255, 255, 255), 1)
            # Tube leading offscreen
            cv2.ellipse(frame, (nose_x + 5, nose_y + 8), (20, 25), 45, 0, 90, (200, 200, 200), 1)
        elif self.oxygen_mask_state == "partially_removed":
            # Mask hanging off to the side (Yellow)
            cv2.ellipse(frame, (nose_x + 12, nose_y + 10), (10, 7), 30, 0, 180, (0, 255, 255), -1)
        elif self.oxygen_mask_state == "hanging_neck":
            # Mask around neck (Yellow)
            neck_x, neck_y = int(self.joint_coords["neck"][0]), int(self.joint_coords["neck"][1])
            cv2.ellipse(frame, (neck_x, neck_y - 2), (12, 6), 0, 0, 180, (0, 255, 255), -1)
        # If "removed", nothing is drawn near the face/neck
        
        # Overlay flashing Critical Alert Banner on video if critical triggers
        is_o2_removed = self.oxygen_mask_state in ["removed", "hanging_neck"]
        is_leaving_bed = self.state in ["standing", "outside"]
        if is_leaving_bed and is_o2_removed:
            # Critical flashing banner (border only, no text)
            pulse_banner = int(127 + 128 * math.sin(time.time() * 12))
            banner_bg = (0, 0, pulse_banner)
            cv2.rectangle(frame, (10, self.height - 50), (self.width - 10, self.height - 10), banner_bg, 2)

        # Apply night vision filter if lights_off is active
        if self.lights_off:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            nv_frame = np.zeros_like(frame)
            nv_frame[:, :, 1] = gray # Green channel full intensity
            nv_frame[:, :, 0] = cv2.multiply(gray, 0.15) # Blue channel minor tint
            nv_frame[:, :, 2] = cv2.multiply(gray, 0.15) # Red channel minor tint
            
            # Add scanlines
            for y_line in range(0, self.height, 4):
                cv2.line(nv_frame, (0, y_line), (self.width, y_line), (0, 30, 0), 1)
            # IR Indicator text
            cv2.putText(nv_frame, "IR NIGHT VISION - ACTIVE", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            frame = nv_frame

        return frame, True, [x1, y1, x2, y2], self.joint_coords, self.oxygen_mask_state, self.nebulizer_mask_state, 0.95

# Global instance for app
patient_simulator = PatientSimulator()
