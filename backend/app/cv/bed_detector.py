import cv2
import numpy as np
from ..config import settings

class BedDetector:
    def __init__(self):
        # Local cache for ROI settings (bed_id -> list of normalized vertices)
        self.roi_cache = {
            "Bed-01": settings.DEFAULT_BED_ROI
        }
        
    def set_roi(self, bed_id: str, polygon: list[tuple[float, float]]):
        """Set manual ROI coordinates (normalized 0-1) for a bed."""
        if len(polygon) >= 3: # Needs to be a valid polygon
            self.roi_cache[bed_id] = polygon

    def get_roi_polygon(self, bed_id: str) -> list[tuple[float, float]]:
        """Get ROI coordinates (normalized 0-1) for a bed."""
        return self.roi_cache.get(bed_id, settings.DEFAULT_BED_ROI)

    def get_roi_pixel_polygon(self, bed_id: str, width: int, height: int) -> np.ndarray:
        """Get ROI coordinates in pixel coordinates as a numpy array of points."""
        normalized_poly = self.get_roi_polygon(bed_id)
        pixel_poly = []
        for x, y in normalized_poly:
            pixel_poly.append([int(x * width), int(y * height)])
        return np.array(pixel_poly, dtype=np.int32)

    def detect_bed_yolo(self, frame, yolo_model) -> list[tuple[float, float]]:
        """
        Attempts to detect a hospital bed using a YOLO model.
        Returns the normalized coordinates of the detected bed, or None if not found.
        """
        if yolo_model is None:
            return None
            
        try:
            results = yolo_model(frame, verbose=False)
            h, w = frame.shape[:2]
            for result in results:
                boxes = result.boxes
                for box in boxes:
                    class_id = int(box.cls[0])
                    class_name = result.names[class_id]
                    if class_name == "bed":
                        # Convert box to normalized coordinates
                        xyxy = box.xyxy[0].tolist()
                        x1, y1, x2, y2 = xyxy
                        # Generate a 4-point polygon from the bounding box
                        normalized_poly = [
                            (x1 / w, y1 / h),
                            (x2 / w, y1 / h),
                            (x2 / w, y2 / h),
                            (x1 / w, y2 / h)
                        ]
                        return normalized_poly
        except Exception as e:
            print(f"YOLO bed detection error: {e}")
            
        return None

    def check_overlap(self, person_box: list[int], bed_id: str, width: int, height: int) -> float:
        """
        Calculates the ratio of the person box that overlaps with the Bed ROI polygon.
        person_box is [x1, y1, x2, y2] in pixels.
        Returns overlap percentage (0.0 to 1.0).
        """
        px1, py1, px2, py2 = person_box
        person_area = max(1, (px2 - px1) * (py2 - py1))
        
        # Get bed polygon in pixel coordinates
        bed_poly = self.get_roi_pixel_polygon(bed_id, width, height)
        
        # Create mask of person box
        mask_box = np.zeros((height, width), dtype=np.uint8)
        cv2.rectangle(mask_box, (px1, py1), (px2, py2), 255, -1)
        
        # Create mask of bed polygon
        mask_bed = np.zeros((height, width), dtype=np.uint8)
        cv2.fillPoly(mask_bed, [bed_poly], 255)
        
        intersection = cv2.bitwise_and(mask_box, mask_bed)
        intersection_area = np.count_nonzero(intersection)
        
        return float(intersection_area / person_area)

bed_detector = BedDetector()
