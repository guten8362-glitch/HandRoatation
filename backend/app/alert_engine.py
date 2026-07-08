import time
import datetime
from typing import Callable, Optional
from .config import settings

class AlertEngine:
    def __init__(self):
        # Timers tracking start of violating states
        self.bed_exit_start_time: Optional[float] = None
        self.o2_removal_start_time: Optional[float] = None
        self.neb_removal_start_time: Optional[float] = None
        
        # Triggered state flags
        self.bed_exit_triggered = False
        self.o2_removal_triggered = False
        self.neb_removal_triggered = False
        self.critical_triggered = False
        self.help_call_triggered = False
        
        # Acknowledged flags (resets when state goes back to safe)
        self.acknowledged_alerts = set() # "BED_EXIT", "OXYGEN_REMOVED", "NEBULIZER_REMOVED", "CRITICAL", "HELP_CALL"
        
        # Alert dispatch callback (will be linked to FastAPI websocket/DB broadcaster)
        self.on_alert_callback: Optional[Callable[[str, str, str, str], None]] = None

    def register_callback(self, callback: Callable[[str, str, str, str], None]):
        self.on_alert_callback = callback

    def process_states(self, patient_state: str, o2_mask_state: str, neb_mask_state: str, neb_treatment_active: bool) -> dict:
        """
        Main rules engine. Evaluates patient conditions against timings and returns current alarm flags.
        Returns:
            dict containing:
                - buzzer_active (bool)
                - dashboard_color (str: green, orange, red, flashing_red)
                - status_message (str)
                - active_alerts (list of str)
        """
        now = time.time()
        
        # --- 1. BED EXIT CONDITION ---
        # "outside" or "standing" implies patient has left/is leaving the bed ROI
        is_outside = patient_state in ["standing", "outside"]
        if is_outside:
            if self.bed_exit_start_time is None:
                self.bed_exit_start_time = now
            elif now - self.bed_exit_start_time > settings.BED_EXIT_DURATION_SEC:
                if not self.bed_exit_triggered and "BED_EXIT" not in self.acknowledged_alerts:
                    self.bed_exit_triggered = True
                    self.trigger_alert(
                        alert_type="BED_EXIT",
                        severity="EMERGENCY",
                        description="Patient Leaving Bed - Out of Bed ROI for >2 seconds."
                    )
        else:
            # Patient returned to bed, reset timers/states
            self.bed_exit_start_time = None
            self.bed_exit_triggered = False
            self.acknowledged_alerts.discard("BED_EXIT")
            
        # --- 2. OXYGEN MASK CONDITION ---
        is_o2_removed = o2_mask_state in ["removed", "hanging_neck"]
        if is_o2_removed:
            if self.o2_removal_start_time is None:
                self.o2_removal_start_time = now
            elif now - self.o2_removal_start_time > settings.OXYGEN_MASK_REMOVAL_DURATION_SEC:
                if not self.o2_removal_triggered and "OXYGEN_REMOVED" not in self.acknowledged_alerts:
                    self.o2_removal_triggered = True
                    self.trigger_alert(
                        alert_type="OXYGEN_REMOVED",
                        severity="EMERGENCY",
                        description="Oxygen Mask Removed - Missing from face for >5 seconds."
                    )
        else:
            self.o2_removal_start_time = None
            self.o2_removal_triggered = False
            self.acknowledged_alerts.discard("OXYGEN_REMOVED")
            
        # --- 3. NEBULIZER MASK CONDITION ---
        # Removed during active treatment triggers warning immediately (1s delay to avoid frame glitches)
        is_neb_removed = neb_mask_state == "OFF" and neb_treatment_active
        if is_neb_removed:
            if self.neb_removal_start_time is None:
                self.neb_removal_start_time = now
            elif now - self.neb_removal_start_time > 1.0:
                if not self.neb_removal_triggered and "NEBULIZER_REMOVED" not in self.acknowledged_alerts:
                    self.neb_removal_triggered = True
                    self.trigger_alert(
                        alert_type="NEBULIZER_REMOVED",
                        severity="WARNING",
                        description="Nebulizer Mask OFF - Removed during active treatment."
                    )
        else:
            self.neb_removal_start_time = None
            self.neb_removal_triggered = False
            self.acknowledged_alerts.discard("NEBULIZER_REMOVED")
            
        # --- 4. CRITICAL EMERGENCY CONDITION ---
        # Bed exit AND oxygen mask removed
        # Triggers immediately if both conditions are active
        is_critical = is_outside and is_o2_removed
        if is_critical:
            if not self.critical_triggered and "CRITICAL" not in self.acknowledged_alerts:
                self.critical_triggered = True
                self.trigger_alert(
                    alert_type="CRITICAL",
                    severity="CRITICAL",
                    description="🚨 CRITICAL EMERGENCY: Patient attempting to leave the bed while oxygen support is removed."
                )
        else:
            self.critical_triggered = False
            self.acknowledged_alerts.discard("CRITICAL")
            
        # --- 5. COMPUTE ALARM STATES ---
        # Critical alert overrides all other states
        active_alerts = []
        if self.critical_triggered:
            active_alerts.append("CRITICAL")
        if self.bed_exit_triggered:
            active_alerts.append("BED_EXIT")
        if self.o2_removal_triggered:
            active_alerts.append("OXYGEN_REMOVED")
        if self.neb_removal_triggered:
            active_alerts.append("NEBULIZER_REMOVED")
        if self.help_call_triggered:
            active_alerts.append("HELP_CALL")
            
        # Determine buzzer status (muted if acknowledged)
        unacknowledged_active = [a for a in active_alerts if a not in self.acknowledged_alerts]
        buzzer_active = len(unacknowledged_active) > 0
        
        # Determine colors and messages
        if "CRITICAL" in active_alerts:
            dashboard_color = "flashing_red"
            status_message = "🚨 CRITICAL EMERGENCY: Leaving bed without oxygen!"
        elif "HELP_CALL" in active_alerts:
            dashboard_color = "flashing_red"
            status_message = "🚨 PATIENT CALLING FOR HELP!"
        elif "BED_EXIT" in active_alerts:
            dashboard_color = "red"
            status_message = "Patient Leaving Bed"
        elif "OXYGEN_REMOVED" in active_alerts:
            dashboard_color = "red"
            status_message = "Oxygen Mask Removed"
        elif "NEBULIZER_REMOVED" in active_alerts:
            dashboard_color = "orange"
            status_message = "Nebulizer Mask Removed During Treatment"
        elif patient_state == "sitting_edge":
            dashboard_color = "orange"
            status_message = "Patient Sitting at Edge of Bed"
        elif patient_state == "sleeping":
            dashboard_color = "green"
            status_message = "Patient Sleeping (Secure)"
        else:
            dashboard_color = "green"
            status_message = "Patient Normal"

        return {
            "buzzer_active": buzzer_active,
            "dashboard_color": dashboard_color,
            "status_message": status_message,
            "active_alerts": active_alerts
        }

    def trigger_alert(self, alert_type: str, severity: str, description: str):
        """Dispatches alert to callbacks."""
        if self.on_alert_callback:
            self.on_alert_callback(alert_type, severity, description)

    def acknowledge_alert(self, alert_type: str):
        """Acknowledges an active alert, silencing the buzzer."""
        self.acknowledged_alerts.add(alert_type)
        if alert_type == "HELP_CALL":
            self.help_call_triggered = False

alert_engine = AlertEngine()
