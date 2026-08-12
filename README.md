# AI-Based Real-Time Patient Safety Monitoring System (Production Grade)

An enterprise-grade, production-ready AI patient safety monitoring system designed for hospital environments (ICU, HDU, Emergency, General Ward, Post-operative Ward). Built with Computer Vision, Deep Learning, MediaPipe Pose & Hands, YOLO, FastAPI, and a modern Glassmorphic Nurse Telemetry Dashboard.

---

## 🌟 Key Features & Modules

### 1. 💉 IV Cannula Tampering & Removal Detection (Primary Module)
- **Target Arm Configuration**: Configurable target IV hand (`left` or `right`).
- **Opposite Hand Tracking**: Continuously calculates distance, contact duration, and motion trajectory vectors of the opposite hand relative to the IV insertion ROI.
- **Finger Landmark & Posture Recognition**: Evaluates grip and pinch postures via MediaPipe Pose & Hands.
- **4-Tier Incident Alert Rules**:
  1. `Level 1 Warning (IV_TOUCHING)`: Opposite hand inside IV ROI > 2 seconds.
  2. `Level 2 Alert (IV_GRIPPING)`: Pinch/grip posture detected over insertion site.
  3. `Critical Alert (IV_REMOVAL_ATTEMPT)`: Outward pulling motion vector away from insertion site.
  4. `Emergency Alert (IV_CANULA_REMOVED)`: Cannula landmark disappearance after contact.
- **False Alarm Filtering**: Suppresses transient movements such as scratching, stretching, and blanket adjustment.

### 2. 🟩 Green Oxygen Mask Removal Detection
- **Hybrid Pipeline**: YOLO Face Detection $\rightarrow$ Face ROI Extraction $\rightarrow$ HSV Green Color Segmentation $\rightarrow$ Contour Analysis $\rightarrow$ Shape & Landmark Validation.
- **Rejection Logic**: Rejects green bedsheets, pillows, clothing, medical uniforms, and wall paint.
- **5-Second Temporal Window**: Triggers `OXYGEN_REMOVED` alert when mask is absent continuously for $>5$ seconds.

### 3. 🌬️ Nebulizer Mask Disconnection Detection
- Monitors mask, cup, and tube alignment relative to patient face. Triggers immediate warning if disconnected during active treatment.

### 4. 🛏️ Bed Exit Risk & Countdown Timer
- **Virtual Bed ROI**: Configurable 4-point polygon boundary.
- **Posture Classification**: `Lying`, `Semi-Reclined`, `Sitting`, `Sitting at Edge`, `Standing`, `Outside Bed`.
- **Countdown Overlay**: Displays real-time countdown when patient sits at bed edge for $>2$ seconds before issuing `BED_EXIT` fall risk alert.

### 5. 📽️ 20-Second Incident Video Buffer & Replay
- Circular rolling frame buffer records **10 seconds pre-event** and **10 seconds post-event** for every safety incident.
- 1-click video clip replay directly from the Nurse Dashboard.

### 6. 📊 Nurse Telemetry Dashboard & Exports
- **Glassmorphic Cyber-Medical UI**: Dark mode dashboard with real-time WebSockets telemetry, metric chips, and camera overlays.
- **Interactive ROI Calibration Tool**: Drag-and-drop polygon calibration on live video canvas.
- **Report Exports**: Instant CSV download & print-ready PDF audit reports.

---

## 🛠️ Architecture & Tech Stack

```
Frontend:   HTML5, Vanilla CSS (Glassmorphism), JavaScript (ES6+), WebSockets
Backend:    Python 3.10+, FastAPI, SQLAlchemy, SQLite/PostgreSQL, Redis
AI / CV:    OpenCV, MediaPipe Pose & Hands, YOLOv8/YOLO11, ByteTrack
Deployment: Docker, Docker Compose, Nginx Reverse Proxy
```

---

## 🚀 Quick Start & Installation

### Option A: Local Python Environment
```bash
# 1. Start backend server
cd backend
python run.py

# 2. Open Nurse Dashboard in your browser:
# Navigate to: http://localhost:8000
```

### Option B: Docker Compose Stack
```bash
docker-compose up --build
```

---

## 🧪 Running Automated Tests
```bash
python -m unittest discover -s tests -p "test_*.py"
```

---

## 📄 License & Enterprise Compliance
Built for 24/7 continuous operation in medical telemetry environments with minimal latency ($<300$ms) and high fault tolerance.
