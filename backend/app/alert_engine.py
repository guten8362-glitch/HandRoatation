import time
import datetime
from typing import Callable, Optional, Dict
from .config import settings

class AlertEngine:
    def __init__(self):
        # Timers tracking start of violating states
        self.bed_exit_start_time: Optional[float] = None
        self.o2_removal_start_time: Optional[float] = None
        self.neb_removal_start_time: Optional[float] = None
        self.iv_touch_start_time: Optional[float] = None
        
        # Triggered state flags
        self.bed_exit_triggered = False
        self.o2_removal_triggered = False
        self.neb_removal_triggered = False
        self.iv_touch_triggered = False
        self.iv_grip_triggered = False
        self.iv_pull_triggered = False
        self.critical_triggered = False
        self.help_call_triggered = False
        
        # Acknowledged flags (resets when state goes back to safe)
        self.acknowledged_alerts = set()
        
        # Alert dispatch callback (linked to FastAPI websocket/DB broadcaster)
        self.on_alert_callback: Optional[Callable[[str, str, str, dict], None]] = None

    def register_callback(self, callback: Callable[[str, str, str, dict], None]):
        self.on_alert_callback = callback

    def process_states(
        self,
        patient_state: str,
        o2_mask_state: str,
        neb_mask_state: str,
        neb_treatment_active: bool,
        iv_data: Optional[Dict] = None
    ) -> dict:
        """
        Main rules engine. Evaluates patient conditions against timings and returns current alarm flags.
        """
        now = time.time()
        bed_countdown = None
        
        # --- 1. BED EXIT / LEG OUT CONDITION ---
        is_outside = patient_state in ["sitting_edge", "standing", "outside"]
        if is_outside:
            if self.bed_exit_start_time is None:
                self.bed_exit_start_time = now
                
            elapsed_bed = now - self.bed_exit_start_time
            threshold_bed = settings.BED_EXIT_DURATION_SEC if patient_state != "sitting_edge" else 2.0
            remaining_sec = max(0.0, threshold_bed - elapsed_bed)
            bed_countdown = round(remaining_sec, 1)
            
            if elapsed_bed > threshold_bed:
                if not self.bed_exit_triggered and "BED_EXIT" not in self.acknowledged_alerts:
                    self.bed_exit_triggered = True
                    desc = "🚨 Patient Sitting at Bed Edge >2s - Risk of Fall!" if patient_state == "sitting_edge" else "Patient Leaving Bed - Out of Bed ROI!"
                    severity = "HIGH" if patient_state == "sitting_edge" else "CRITICAL"
                    self.trigger_alert(
                        alert_type="BED_EXIT",
                        severity=severity,
                        description=desc,
                        metadata={"patient_state": patient_state}
                    )
        else:
            self.bed_exit_start_time = None
            self.bed_exit_triggered = False
            self.acknowledged_alerts.discard("BED_EXIT")
            
        # --- 2. OXYGEN MASK CONDITION ---
        is_o2_removed = o2_mask_state in ["removed", "hanging_neck", "partially_removed"]
        if is_o2_removed:
            if self.o2_removal_start_time is None:
                self.o2_removal_start_time = now
            elif now - self.o2_removal_start_time > 1.0: # Rapid 1-second detection trigger
                if not self.o2_removal_triggered and "OXYGEN_REMOVED" not in self.acknowledged_alerts:
                    self.o2_removal_triggered = True
                    desc = "Oxygen Mask Pulled Down to Neck!" if o2_mask_state == "hanging_neck" else "Oxygen Mask Removed from Face."
                    self.trigger_alert(
                        alert_type="OXYGEN_REMOVED",
                        severity="HIGH",
                        description=desc
                    )
        else:
            self.o2_removal_start_time = None
            self.o2_removal_triggered = False
            self.acknowledged_alerts.discard("OXYGEN_REMOVED")
            
        # --- 3. NEBULIZER MASK CONDITION ---
        is_neb_removed = neb_mask_state == "OFF" and neb_treatment_active
        if is_neb_removed:
            if self.neb_removal_start_time is None:
                self.neb_removal_start_time = now
            elif now - self.neb_removal_start_time > 1.0:
                if not self.neb_removal_triggered and "NEBULIZER_REMOVED" not in self.acknowledged_alerts:
                    self.neb_removal_triggered = True
                    self.trigger_alert(
                        alert_type="NEBULIZER_REMOVED",
                        severity="MEDIUM",
                        description="Nebulizer Mask OFF - Disconnected during active treatment."
                    )
        else:
            self.neb_removal_start_time = None
            self.neb_removal_triggered = False
            self.acknowledged_alerts.discard("NEBULIZER_REMOVED")

        # --- 4. IV CANNULA TAMPERING CONDITION ---
        iv_state = iv_data.get("iv_state", "SAFE") if iv_data else "SAFE"
        if iv_state == "PULLING_CRITICAL":
            if not self.iv_pull_triggered and "IV_REMOVAL_ATTEMPT" not in self.acknowledged_alerts:
                self.iv_pull_triggered = True
                self.trigger_alert(
                    alert_type="IV_REMOVAL_ATTEMPT",
                    severity="CRITICAL",
                    description="🚨 CRITICAL: Patient pulling IV cannula vector away from insertion site!",
                    metadata=iv_data
                )
        elif iv_state == "GRIPPING_ALERT":
            if not self.iv_grip_triggered and "IV_GRIPPING" not in self.acknowledged_alerts:
                self.iv_grip_triggered = True
                self.trigger_alert(
                    alert_type="IV_GRIPPING",
                    severity="HIGH",
                    description="⚠️ Level 2 Alert: Patient gripping/pinching IV site cannula!",
                    metadata=iv_data
                )
        elif iv_state == "TOUCHING_WARNING":
            if not self.iv_touch_triggered and "IV_TOUCHING" not in self.acknowledged_alerts:
                self.iv_touch_triggered = True
                self.trigger_alert(
                    alert_type="IV_TOUCHING",
                    severity="MEDIUM",
                    description="Level 1 Warning: Opposite hand touching IV site > 2s.",
                    metadata=iv_data
                )
        else:
            self.iv_touch_triggered = False
            self.iv_grip_triggered = False
            self.iv_pull_triggered = False
            self.acknowledged_alerts.discard("IV_REMOVAL_ATTEMPT")
            self.acknowledged_alerts.discard("IV_GRIPPING")
            self.acknowledged_alerts.discard("IV_TOUCHING")

        # --- 5. CRITICAL COMBINATION EMERGENCY CONDITION ---
        is_critical = (is_outside and is_o2_removed) or (self.iv_pull_triggered)
        if is_critical:
            if not self.critical_triggered and "CRITICAL" not in self.acknowledged_alerts:
                self.critical_triggered = True
                self.trigger_alert(
                    alert_type="CRITICAL",
                    severity="CRITICAL",
                    description="🚨 CRITICAL EMERGENCY: Critical patient safety threshold exceeded!"
                )
        else:
            self.critical_triggered = False
            self.acknowledged_alerts.discard("CRITICAL")
            
        # --- 6. COMPUTE ACTIVE ALERTS & BUZZER ---
        active_alerts = []
        if self.critical_triggered:
            active_alerts.append("CRITICAL")
        if self.iv_pull_triggered:
            active_alerts.append("IV_REMOVAL_ATTEMPT")
        if self.iv_grip_triggered:
            active_alerts.append("IV_GRIPPING")
        if self.iv_touch_triggered:
            active_alerts.append("IV_TOUCHING")
        if self.bed_exit_triggered:
            active_alerts.append("BED_EXIT")
        if self.o2_removal_triggered:
            active_alerts.append("OXYGEN_REMOVED")
        if self.neb_removal_triggered:
            active_alerts.append("NEBULIZER_REMOVED")
        if self.help_call_triggered:
            active_alerts.append("HELP_CALL")
            
        unacknowledged_active = [a for a in active_alerts if a not in self.acknowledged_alerts]
        buzzer_active = len(unacknowledged_active) > 0
        
        # Color coding & status messages
        if "CRITICAL" in active_alerts or "IV_REMOVAL_ATTEMPT" in active_alerts:
            dashboard_color = "flashing_red"
            status_message = "🚨 CRITICAL: IV Cannula Removal / Emergency Exit!"
        elif "HELP_CALL" in active_alerts:
            dashboard_color = "flashing_red"
            status_message = "🚨 PATIENT CALLING FOR HELP!"
        elif "OXYGEN_REMOVED" in active_alerts or o2_mask_state == "hanging_neck":
            dashboard_color = "red"
            status_message = "🚨 HIGH ALERT: Oxygen Mask Pulled Down to Neck!"
        elif "IV_GRIPPING" in active_alerts or "BED_EXIT" in active_alerts:
            dashboard_color = "red"
            status_message = "🚨 High Alert: IV Gripping / Bed Exit Risk!"
        elif "IV_TOUCHING" in active_alerts or o2_mask_state == "partially_removed":
            dashboard_color = "orange"
            status_message = "⚠️ Warning: Patient Touching IV / Mask Shifted"
        elif patient_state == "sitting_edge":
            dashboard_color = "orange"
            status_message = f"🚨 Patient at Bed Edge (Countdown: {bed_countdown}s)"
        elif patient_state == "empty_bed":
            dashboard_color = "green"
            status_message = "Bed Empty - Monitoring Standby"
        else:
            dashboard_color = "green"
            status_message = "Patient Safe & Normal"

        return {
            "buzzer_active": buzzer_active,
            "dashboard_color": dashboard_color,
            "status_message": status_message,
            "active_alerts": active_alerts,
            "bed_countdown": bed_countdown
        }

    def trigger_alert(self, alert_type: str, severity: str, description: str, metadata: Optional[dict] = None):
        """Dispatches alert to registered callbacks."""
        if self.on_alert_callback:
            self.on_alert_callback(alert_type, severity, description, metadata or {})

    def acknowledge_alert(self, alert_type: str):
        """Acknowledges an active alert, silencing the buzzer."""
        self.acknowledged_alerts.add(alert_type)
        if alert_type == "HELP_CALL":
            self.help_call_triggered = False

    def acknowledge_all_alerts(self):
        """Acknowledges all active alerts immediately, silencing the siren."""
        self.acknowledged_alerts.update([
            "BED_EXIT", "OXYGEN_REMOVED", "NEBULIZER_REMOVED",
            "IV_REMOVAL_ATTEMPT", "IV_GRIPPING", "IV_TOUCHING",
            "CRITICAL", "HELP_CALL"
        ])
        self.help_call_triggered = False

alert_engine = AlertEngine()
