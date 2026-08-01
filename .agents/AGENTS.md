# Project Guidelines: PhysioMotion AI

## Strict Exercise Accuracy & Posture Enforcement
This project relies on strict accuracy for physical therapy exercises. Never regress the accuracy logic! 
- **The Teleporter Bug**: When validating a patient's posture (e.g. ensuring the arm is down alongside the body during an elbow flexion), do **not** simply pause or freeze the state machine if the posture is invalid. If you do, the user can cheat the rep (the "teleporter bug"). You must **ABORT and RESET** the state machine (`self.state_machine.reset()`) back to `WAITING` whenever a posture violation occurs.
- **Dynamic Auto-Reference Locking**: We dynamically lock the baseline angle of the limb. If the user extends their limb further into the resting direction than the currently locked baseline (e.g. extending arm perfectly straight to 180 degrees), you must automatically improve the `reference_angle` to this new better value. This strictly enforces full Range of Motion (ROM) on subsequent reps.
- **State Machine Tolerances**: Repetitions require strict tolerances. The `ExerciseStateMachine` uses a 15% tolerance (`start_tolerance=0.15`) for the start/return, and 85% (`peak_tolerance=0.85`) for the peak. Do not loosen these tolerances, as doing so allows random wiggling to be counted as reps.
- **3D Angle Checks**: When determining torso-to-limb alignment (e.g. is the upper arm aligned to the body?), always pass the full 3D coordinates `(x, y, z)` into `calculate_angle()`. A simple 2D projection fails to detect forward flexion accurately when the user faces the camera.
