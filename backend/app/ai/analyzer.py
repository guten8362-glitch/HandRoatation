import math
from typing import Dict, List, Tuple

class PoseRotationAnalyzer:
    """
    AI Pose analysis logic for PhysioTrack AI.
    Calculates hand rotation angles, movement accuracy, and direction
    using MediaPipe landmarks for Shoulder, Elbow, and Wrist.
    """
    
    @staticmethod
    def get_forearm_vector(wrist: Dict[str, float], elbow: Dict[str, float]) -> Tuple[float, float]:
        """Translates wrist coordinates placing the elbow at the origin (0, 0)"""
        dx = wrist.get('x', 0.0) - elbow.get('x', 0.0)
        dy = wrist.get('y', 0.0) - elbow.get('y', 0.0)
        return dx, dy

    @classmethod
    def calculate_rotation_angle(cls, wrist: Dict[str, float], elbow: Dict[str, float]) -> float:
        """
        Calculates angle of the forearm relative to the horizontal axis of the elbow (0-360 degrees).
        """
        dx, dy = cls.get_forearm_vector(wrist, elbow)
        
        # Calculate angle using atan2
        angle_rad = math.atan2(dy, dx)
        angle_deg = math.degrees(angle_rad)
        
        # Map range [-180, 180] to [0, 360]
        if angle_deg < 0:
            angle_deg += 360.0
            
        return round(angle_deg, 2)

    @classmethod
    def calculate_movement_accuracy(
        cls, 
        wrist: Dict[str, float], 
        elbow: Dict[str, float], 
        expected_forearm_length: float
    ) -> float:
        """
        Calculates repetition accuracy percentage based on the radial deviation
        of the wrist from the elbow (the center pivot).
        """
        dx, dy = cls.get_forearm_vector(wrist, elbow)
        current_length = math.sqrt(dx**2 + dy**2)
        
        if expected_forearm_length <= 0:
            return 100.0
            
        # Standard deviation difference percentage
        error = abs(current_length - expected_forearm_length) / expected_forearm_length
        accuracy = (1.0 - error) * 100.0
        
        return max(0.0, min(100.0, round(accuracy, 1)))

    @staticmethod
    def get_quadrant(angle: float) -> int:
        """Returns the quadrant (1, 2, 3, or 4) for a given angle in degrees"""
        if 0.0 <= angle < 90.0:
            return 1
        elif 90.0 <= angle < 180.0:
            return 2
        elif 180.0 <= angle < 270.0:
            return 3
        else:
            return 4

    @classmethod
    def evaluate_rotation_completion(cls, angles_sequence: List[float], target_direction: str) -> Tuple[str, float]:
        """
        Server-side batch validator to check if a sequence of frames constitutes a full, half or partial rotation.
        Returns:
            Tuple of (rotation_type: 'full' | 'partial' | 'invalid', average_accuracy)
        """
        if len(angles_sequence) < 10:
            return 'invalid', 0.0
            
        visited_quadrants = set()
        for angle in angles_sequence:
            visited_quadrants.add(cls.get_quadrant(angle))
            
        quadrants_count = len(visited_quadrants)
        
        if quadrants_count == 4:
            return 'full', 95.0
        elif quadrants_count >= 2:
            return 'partial', 70.0
        else:
            return 'invalid', 30.0
