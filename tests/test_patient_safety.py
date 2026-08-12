import unittest
import time
import sys
import os
import numpy as np

# Ensure backend path is available
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'backend')))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.config import load_json_config, settings
from app.alert_engine import AlertEngine
from app.cv.iv_detector import IVCannulaDetector

class TestPatientSafetySystem(unittest.TestCase):

    def test_json_config_loading(self):
        cfg = load_json_config()
        self.assertIsNotNone(cfg)
        self.assertIn("fps_target", cfg)
        self.assertIn(settings.FPS_TARGET, [20, 30])

    def test_bed_exit_countdown_alert(self):
        engine = AlertEngine()
        
        # Sitting at edge should initiate countdown
        res = engine.process_states("sitting_edge", "correctly_worn", "ON", True)
        self.assertIsNotNone(res["bed_countdown"])
        self.assertLessEqual(res["bed_countdown"], 2.0)
        self.assertNotIn("BED_EXIT", res["active_alerts"])
        
        # Wait 2.1 seconds to simulate countdown expiration
        time.sleep(2.1)
        res_after = engine.process_states("sitting_edge", "correctly_worn", "ON", True)
        self.assertIn("BED_EXIT", res_after["active_alerts"])

    def test_iv_cannula_tampering_rules(self):
        detector = IVCannulaDetector()
        detector.set_iv_hand("left")
        
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        joints = {
            "l_wrist": (0.3, 0.4),
            "l_elbow": (0.3, 0.6),
            "r_wrist": (0.31, 0.41), # Right hand inside Left IV ROI
            "l_shoulder": (0.3, 0.2),
            "r_shoulder": (0.5, 0.2)
        }
        
        # Initial touch
        res1 = detector.detect_tampering(frame, joints, "lying")
        self.assertEqual(res1["iv_state"], "SAFE")
        
        # Simulate contact for > 2 seconds
        time.sleep(2.1)
        res2 = detector.detect_tampering(frame, joints, "lying")
        self.assertEqual(res2["iv_state"], "TOUCHING_WARNING")
        self.assertGreaterEqual(res2["contact_duration_sec"], 2.0)

    def test_oxygen_mask_removal_timer(self):
        engine = AlertEngine()
        
        # Mask removed briefly should not trigger immediately
        res1 = engine.process_states("lying", "removed", "ON", True)
        self.assertNotIn("OXYGEN_REMOVED", res1["active_alerts"])
        
        # Wait past 5 seconds
        time.sleep(5.1)
        res2 = engine.process_states("lying", "removed", "ON", True)
        self.assertIn("OXYGEN_REMOVED", res2["active_alerts"])

if __name__ == '__main__':
    unittest.main()
