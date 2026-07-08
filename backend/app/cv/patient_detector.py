import cv2
import numpy as np
from .bed_detector import bed_detector

class PatientDetector:
    def __init__(self):
        self.patient_track_id = None
        self.track_history = {} # track_id -> frames overlapping bed

    def detect_and_track_patient(self, frame, yolo_model, bed_id: str) -> tuple[bool, list[int], float]:
        """
        Detects people, tracks them, and determines who the patient is based on Bed ROI overlap history.
        Returns:
            patient_detected (bool)
            patient_box (list of [x1, y1, x2, y2] in pixels)
            overlap_ratio (float, 0.0 to 1.0)
        """
        if yolo_model is None:
            return False, [], 0.0
            
        try:
            h, w = frame.shape[:2]
            
            # Run tracking with ByteTrack (built into ultralytics)
            results = yolo_model.track(frame, persist=True, classes=[0], verbose=False) # class 0 is person
            
            people_detections = []
            
            for result in results:
                if result.boxes is None or result.boxes.id is None:
                    # Tracking not yet initialized, fallback to standard detections
                    if result.boxes is not None:
                        for box in result.boxes:
                            xyxy = box.xyxy[0].tolist()
                            people_detections.append({
                                "box": [int(x) for x in xyxy],
                                "track_id": -1
                            })
                    continue
                    
                boxes = result.boxes.xyxy.cpu().numpy()
                track_ids = result.boxes.id.cpu().numpy().astype(int)
                
                for box, track_id in zip(boxes, track_ids):
                    people_detections.append({
                        "box": [int(x) for x in box],
                        "track_id": int(track_id)
                    })
            
            if not people_detections:
                return False, [], 0.0
                
            # Evaluate overlap with bed ROI for all detected people
            best_person = None
            max_overlap = -1.0
            
            for p in people_detections:
                overlap = bed_detector.check_overlap(p["box"], bed_id, w, h)
                p["overlap"] = overlap
                
                # Update tracking history
                tid = p["track_id"]
                if tid != -1:
                    if tid not in self.track_history:
                        self.track_history[tid] = 0
                    if overlap > 0.4:
                        self.track_history[tid] += 1
                
                # Find patient
                # Case A: We already locked onto a patient track ID
                if self.patient_track_id is not None and tid == self.patient_track_id:
                    best_person = p
                    break
                    
                # Case B: Identify patient based on highest overlap
                if overlap > max_overlap:
                    max_overlap = overlap
                    best_person = p
            
            # If we didn't find the locked patient, but found someone else with significant overlap, lock onto them
            if best_person is None and people_detections:
                # Sort by who has spent the most time overlapping the bed, or just current overlap
                sorted_by_history = sorted(
                    people_detections,
                    key=lambda x: self.track_history.get(x["track_id"], 0) if x["track_id"] != -1 else x["overlap"],
                    reverse=True
                )
                best_person = sorted_by_history[0]
                if best_person["track_id"] != -1 and best_person["overlap"] > 0.4:
                    self.patient_track_id = best_person["track_id"]
                    
            if best_person:
                return True, best_person["box"], best_person["overlap"]
                
        except Exception as e:
            print(f"Error in patient tracking: {e}")
            
        return False, [], 0.0

patient_detector = PatientDetector()
