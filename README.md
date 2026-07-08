# AI-Based Smart Patient Safety Monitoring System

This project is a real-time computer vision system that monitors hospital patients using an overhead camera. It detects unsafe situations (such as bed exits, oxygen mask removal, and nebulizer mask removal) and immediately notifies caregivers via a central nurse dashboard and a simulated mobile application.

The project is structured into **8 distinct modules** to ensure scalability, ease of debugging, and robust operation.

---

## Key Features

1. **Module 1: Bed Detection** - Defines the hospital bed boundaries as a Region of Interest (ROI) using automatic YOLOv8/v11 class matching or manual UI-based calibration.
2. **Module 2: Patient Detection & Tracking** - Tracks the patient inside and outside the ROI using YOLO person detection and ByteTrack tracking.
3. **Module 3: Pose Estimation** - Utilizes MediaPipe Pose to estimate joint positions and classify patient states: *Lying on bed*, *Sitting up*, *Sitting at edge of bed*, *Standing*, and *Outside bed*.
4. **Module 4: Oxygen/Nebulizer Mask Detection** - Monitors whether masks are correctly worn, partially removed, hanging around the neck, or fully removed using color/FaceMesh heuristics or custom YOLO models.
5. **Module 5: Alert Engine** - Rules engine evaluating constraint violations over time (e.g., patient outside bed > 2 seconds, oxygen mask removed > 5 seconds, or nebulizer mask removed during active treatment) and triggering critical sirens.
6. **Module 6: Nurse Dashboard** - Premium glassmorphic dark-mode web application featuring live stream feeds, patient status HUD cards, active alarms, and alarm log tables.
7. **Module 7: Mobile Notifications** - A realistic mobile app emulator embedded inside the dashboard. It receives real-time simulated push notifications, alarm details, and video snapshots, and allows caregivers to acknowledge and silence alerts from their mobile devices.
8. **Module 8: Event Logging** - Auto-instantiated database (SQLite out-of-the-box, with PostgreSQL environment support) tracking safety logs and caregiver acknowledgements.

---

## Quick Start (Interactive Simulation Mode)

To make it instantly testable without specialized camera hardware or native packages compiling on new environments, the system starts in **Interactive Simulation Mode** by default. A virtual patient is rendered inside a styled hospital bed environment, and you can trigger poses and mask statuses directly from the control panel to see the alerts fire in real-time.

### Prerequisite
Make sure Python 3.10+ is installed on your system.

### 1. Install Dependencies
Run the following commands inside the project directory:

```bash
cd backend
pip install -r requirements.txt
```

### 2. Start the Server
Run the convenience startup script:

```bash
python3 run.py
```
The server will start on `http://localhost:8000`.

### 3. Open the Dashboard
Open your web browser and navigate to:
[http://localhost:8000](http://localhost:8000)

---

## Core Folder Structure

- `backend/app/`
  - `main.py` - FastAPI app initialization, API routers, and WebSocket broadcast manager.
  - `config.py` - App parameters, timings, and database paths.
  - `database.py` & `models.py` - Database engines, SessionLocals, and SQLAlchemy models.
  - `cv_pipeline.py` - Integrates OpenCV capture, YOLO tracking, MediaPipe Pose, and alert rules.
  - `alert_engine.py` - Temporal state check logic (e.g., bed exit timing checks).
  - `firebase_helper.py` - Dispatches Firebase Admin Cloud Messages (with mock logging fallback).
  - `cv/`
    - `simulator.py` - Renders simulated bed grids, patient joint coordinates, and mask outlines.
    - `bed_detector.py` - YOLO bed classifier & ROI calculations.
    - `patient_detector.py` - Tracks person coordinates.
    - `pose_estimator.py` - Classifies joints into pose categories.
    - `mask_detector.py` - Checks lips/nose patches for green/white plastic overlays.
- `frontend/`
  - `index.html` - Dashboard HTML + Mobile device frame mockup.
  - `css/style.css` - Custom styling: Obsidian dark themes, glassmorphism templates, pulsing alarm animations.
  - `js/app.js` - WebSockets, canvas drawings, Web Audio API alarm oscillator, and REST API triggers.

---

## Production Setup & Hardware Deploy

When you are ready to deploy to a real ward:

1. **Connect Camera:** Ensure a webcam or USB overhead camera is connected.
2. **Disable Simulation Mode:** Open `backend/app/config.py` and set `SIMULATION_MODE = False`.
3. **Database Setup:** Connect to a PostgreSQL database by supplying the `DATABASE_URL` environment variable:
   ```bash
   export DATABASE_URL="postgresql://user:password@localhost:5432/patient_safety"
   ```
4. **Firebase Notifications:** Supply your service account credentials file:
   ```bash
   export FIREBASE_CREDENTIALS_PATH="/path/to/firebase-credentials.json"
   ```
