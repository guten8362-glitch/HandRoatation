# PhysioTrack AI: Technical Design & Architecture Specification

PhysioTrack AI is a modern, AI-powered remote physical therapy application designed to track, guide, and analyze upper-limb hand and arm rotation exercises. By utilizing standard consumer webcams or mobile camera feeds, the system processes pose estimation keypoints locally and coordinates session tracking with a FastAPI backend to automate repetition counting, range-of-motion (ROM) analysis, and compliance reporting.

---

## 1. Modern Healthcare Color Palette & Design System

The application employs a professional clinical theme tailored to be clean, non-intimidating, high-contrast, and accessible for elderly patients.

### Color Tokens

| Token Name | Hex Code | Tailwind Equivalent | Usage / Purpose |
| :--- | :--- | :--- | :--- |
| **Primary (Teal)** | `#0D9488` | `teal-600` | Accent buttons, active states, correct movements, primary brand |
| **Secondary (Blue)** | `#0284C7` | `sky-600` | Skeletons, info cards, secondary metrics, primary text guides |
| **Background (Light)** | `#F8FAFC` | `slate-50` | Default light mode backdrop (clean clinical look) |
| **Surface (Card)** | `#FFFFFF` | `white` | Cards, panels, modals with soft shadows |
| **Text Primary** | `#0F172A` | `slate-900` | High-contrast body text and headers |
| **Text Secondary**| `#475569` | `slate-600` | Sub-labels, captions, metadata |
| **Success (Green)** | `#10B981` | `emerald-500` | Perfect repetition, high accuracy, target reached |
| **Warning (Yellow)**| `#F59E0B` | `amber-500` | Partial repetition, incomplete range of motion |
| **Alert (Red)** | `#EF4444` | `red-500` | Incorrect movement, critical posture warning, stop actions |

### Spacing & Elevation
- **Border Radii**: Cards and buttons use `16px` (`rounded-2xl`) or `12px` (`rounded-xl`) to feel friendly and modern.
- **Elevation**: Soft, blurred shadows: `box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05)`.
- **Typography**: Primary typeface is **Inter** or **Outfit** for clean geometry and readability at large sizes (critical for elderly users standing 6-8 feet away from the screen).

---

## 2. Screen-by-Screen Wireframes

### Screen 2.1: Patient & Therapist Login
```
+-------------------------------------------------------------+
|                                                             |
|                       PHYSIOTRACK AI                        |
|             [Brand Icon: Rotating Circular Arrow]           |
|                                                             |
|          +---------------------------------------+          |
|          |  [ Patient Login ]  |   Therapist     |          |
|          +---------------------------------------+          |
|                                                             |
|          Email Address                                      |
|          [ john.doe@email.com                  ]            |
|                                                             |
|          Password                                           |
|          [ **********                          ]            |
|                                                             |
|          [X] Remember Me          Forgot Password?          |
|                                                             |
|          +---------------------------------------+          |
|          |                LOG IN                 |          |
|          +---------------------------------------+          |
|                                                             |
|          Don't have an account? Sign Up                     |
+-------------------------------------------------------------+
```

### Screen 2.2: Patient Dashboard
```
+-------------------------------------------------------------+
|  (Menu)                  PHYSIOTRACK AI         (User Icon) |
+-------------------------------------------------------------+
|  Welcome back, John!                                        |
|  Today's Progress: [===============>--------] 60%           |
+-------------------------------------------------------------+
|  +---------------------------+ +--------------------------+ |
|  | TOTAL ROTATIONS           | | AVERAGE ACCURACY         | |
|  |     42 / 70               | |     88%                  | |
|  |  [o] 30 Full   [x] 12 Half | |  [=== Green Indicator ==]| |
|  +---------------------------+ +--------------------------+ |
|  +---------------------------+ +--------------------------+ |
|  | CLOCKWISE                 | | ANTICLOCKWISE            | |
|  |     26                    | |     16                   | |
|  +---------------------------+ +--------------------------+ |
+-------------------------------------------------------------+
|  WEEKLY PROGRESS                                            |
|  Mon   Tue   Wed   Thu   Fri   Sat   Sun                    |
|  [#]   [#]   [#]   [ ]   [ ]   [ ]   [ ]                    |
|  (30)  (45)  (42)  --    --    --    --                     |
+-------------------------------------------------------------+
|  [ START NEW SESSION BUTTON ]                               |
+-------------------------------------------------------------+
```

### Screen 2.3: Exercise Configuration & Session Start (Therapist / Patient Settings)
```
+-------------------------------------------------------------+
|  <- Back to Dashboard                                       |
+-------------------------------------------------------------+
|  EXERCISE SESSION SETUP                                     |
|                                                             |
|  Select Hand:                                               |
|  ( ) Left Hand             (*) Right Hand                   |
|                                                             |
|  Select Direction:                                          |
|  (*) Clockwise             ( ) Anticlockwise  ( ) Both       |
|                                                             |
|  Target Repetitions:                                        |
|  [-]  10  [+]                                               |
|                                                             |
|  Voice Assistance:                                          |
|  [ON] Enabled / Voice Guidance                              |
|                                                             |
|  +-------------------------------------------------------+  |
|  |                START EXERCISE SESSION                 |  |
|  +-------------------------------------------------------+  |
+-------------------------------------------------------------+
```

### Screen 2.4: Real-time Camera Monitoring (Main AI Interface)
```
+-------------------------------------------------------------+
|  [X] CANCEL SESSION                           Time: 00:42   |
+-------------------------------------------------------------+
|                                                             |
|   +-----------------------------------------------------+   |
|   |                  [Webcam Feed]                      |   |
|   |                                                     |   |
|   |         (Shoulder)                                  |   |
|   |             |                                       |   |
|   |             | (Skeleton line)                       |   |
|   |             v                                       |   |
|   |          (Elbow) <====== (Circular Path Guide)      |   |
|   |             |           /             \             |   |
|   |             |          |   (Wrist)     |            |   |
|   |             v          |    /          |            |   |
|   |          [Wrist] ------+---*           |            |   |
|   |                         \             /             |   |
|   |                          \___________/              |   |
|   |                                                     |   |
|   |    [ STATUS: CORRECT MOVEMENT ]                     |   |
|   +-----------------------------------------------------+   |
|                                                             |
+-------------------------------------------------------------+
|  ANGLE: 145 deg   |   REPS: 6 / 10   |   ACCURACY: 92%      |
|  [|| Pause]                                  [Audio On]     |
+-------------------------------------------------------------+
```

### Screen 2.5: Session Summary
```
+-------------------------------------------------------------+
|  SESSION COMPLETED!                                         |
|  "Excellent range of motion today, John!"                   |
+-------------------------------------------------------------+
|  SUMMARY STATS                                              |
|  - Active Duration: 2 mins 15 secs                          |
|  - Repetitions Completed: 10 / 10                           |
|  - Full 360 Rotations: 8                                    |
|  - Partial Rotations: 2                                     |
|  - Average Accuracy: 94%                                    |
|  - Direction: Clockwise                                     |
+-------------------------------------------------------------+
|  ACHIEVEMENT EARNED:                                        |
|  [Badge: Golden Circle] "Perfect accuracy session!"         |
+-------------------------------------------------------------+
|  THERAPIST FEEDBACK:                                        |
|  "Great improvement. Keep elbow fixed at 90 deg."           |
+-------------------------------------------------------------+
|  [ DOWNLOAD PDF REPORT ]       [ BACK TO DASHBOARD ]        |
+-------------------------------------------------------------+
```

### Screen 2.6: Therapist Dashboard & Analytics
```
+-------------------------------------------------------------+
|  Therapist Portal                              (Dr. Smith)  |
+-------------------------------------------------------------+
|  PATIENT DIRECTORY                                          |
|  Search Patient: [ John Do|                       ]         |
|                                                             |
|  +-------------------------------------------------------+  |
|  | John Doe (Age 64)                                     |  |
|  | Last Session: Today | Compliance: 92% | Status: Good  |  |
|  | [View Details]  [Schedule session]                    |  |
|  +-------------------------------------------------------+  |
|  | Sarah Connor (Age 45)                                 |  |
|  | Last Session: 2 days ago | Compliance: 75% | ROM: Low  |  |
|  | [View Details]  [Schedule session]                    |  |
|  +-------------------------------------------------------+  |
+-------------------------------------------------------------+
|  CLINIC ANALYTICS                                           |
|  - Total Active Patients: 18                                |
|  - Average Recovery Rate: +14% Range of Motion increase     |
+-------------------------------------------------------------+
```

---

## 3. Component Hierarchy

The components are structured using standard atomic design patterns (Atoms, Molecules, Organisms, Pages).

```mermaid
graph TD
    App[App Entry] --> AuthPage[Auth Page]
    App --> PatientLayout[Patient Layout]
    App --> TherapistLayout[Therapist Layout]
    
    PatientLayout --> PatDashboard[Patient Dashboard]
    PatientLayout --> SessionConfig[Session Config]
    PatientLayout --> CameraSession[Camera Active Session]
    PatientLayout --> SummaryPage[Session Summary]
    
    TherapistLayout --> TherDashboard[Therapist Dashboard]
    TherapistLayout --> PatientDetail[Patient Detail & Analytics]

    %% Components
    PatDashboard --> StatCard[Stat Card Molecule]
    PatDashboard --> ProgressRing[Progress Ring Atom]
    PatDashboard --> WeeklyChart[Weekly Progress Chart Molecule]
    
    CameraSession --> CameraFeed[Camera Feed Component]
    CameraSession --> CanvasOverlay[Canvas Overlay Skeleton Atom]
    CameraSession --> MetricsBar[Metrics Status Bar Molecule]
    CameraSession --> VoicePrompt[Voice Synthesizer Atom]
    
    SummaryPage --> BadgeDisplay[Badge Icon Atom]
    SummaryPage --> PDFDownloader[PDF Download Trigger Atom]

    TherDashboard --> PatientCard[Patient Summary Card Molecule]
    TherDashboard --> ComplianceChart[Compliance & ROM Graph Molecule]
```

---

## 4. Database Schema (PostgreSQL)

Below is the design of the database. Primary keys are UUIDv4 to support distributed generation and enhanced security.

### Entity Relationship Diagram
```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar first_name
        varchar last_name
        varchar role "patient | therapist"
        timestamp created_at
    }
    THERAPISTS {
        uuid id PK
        uuid user_id FK
        varchar license_number
        varchar specialization
    }
    PATIENTS {
        uuid id PK
        uuid user_id FK
        uuid therapist_id FK
        date date_of_birth
        varchar injury_details
    }
    EXERCISE_SESSIONS {
        uuid id PK
        uuid patient_id FK
        varchar target_hand "left | right"
        varchar direction "clockwise | anticlockwise"
        integer target_reps
        integer completed_reps
        integer full_rotations
        integer partial_rotations
        float average_accuracy
        integer duration_seconds
        text therapist_notes
        timestamp created_at
    }
    REPETITION_LOGS {
        uuid id PK
        uuid session_id FK
        integer rep_number
        float max_angle
        float min_angle
        float average_accuracy
        varchar rotation_type "full | partial"
        timestamp completed_at
    }
    ACHIEVEMENT_BADGES {
        uuid id PK
        uuid patient_id FK
        varchar badge_type "perfect_accuracy | streak_5_days | compliance_master"
        timestamp awarded_at
    }

    USERS ||--o| THERAPISTS : "is a therapist"
    USERS ||--o| PATIENTS : "is a patient"
    THERAPISTS ||--o{ PATIENTS : "manages"
    PATIENTS ||--o{ EXERCISE_SESSIONS : "performs"
    EXERCISE_SESSIONS ||--o{ REPETITION_LOGS : "logs repetitions"
    PATIENTS ||--o{ ACHIEVEMENT_BADGES : "earns"
```

### PostgreSQL DDL Setup Script
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('patient', 'therapist')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Therapists Table
CREATE TABLE therapists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    license_number VARCHAR(100) UNIQUE NOT NULL,
    specialization VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Patients Table
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    therapist_id UUID REFERENCES therapists(id) ON DELETE SET NULL,
    date_of_birth DATE,
    injury_details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Exercise Sessions Table
CREATE TABLE exercise_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    target_hand VARCHAR(10) NOT NULL CHECK (target_hand IN ('left', 'right')),
    direction VARCHAR(20) NOT NULL CHECK (direction IN ('clockwise', 'anticlockwise', 'both')),
    target_reps INT NOT NULL,
    completed_reps INT NOT NULL DEFAULT 0,
    full_rotations INT NOT NULL DEFAULT 0,
    partial_rotations INT NOT NULL DEFAULT 0,
    average_accuracy FLOAT DEFAULT 0.0,
    duration_seconds INT NOT NULL DEFAULT 0,
    therapist_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Repetition Logs Table (Fine-grained logging of each movement circle)
CREATE TABLE repetition_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES exercise_sessions(id) ON DELETE CASCADE,
    rep_number INT NOT NULL,
    max_angle FLOAT NOT NULL,
    min_angle FLOAT NOT NULL,
    average_accuracy FLOAT NOT NULL,
    rotation_type VARCHAR(15) NOT NULL CHECK (rotation_type IN ('full', 'partial')),
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Achievement Badges Table
CREATE TABLE achievement_badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    badge_type VARCHAR(50) NOT NULL,
    awarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_sessions_patient ON exercise_sessions(patient_id);
CREATE INDEX idx_rep_logs_session ON repetition_logs(session_id);
CREATE INDEX idx_patients_therapist ON patients(therapist_id);
```

---

## 5. API Architecture

All endpoints are prefix-grouped under `/api/v1` and enforce JWT Bearer Authentication.

### 5.1 Authentication endpoints
* **POST `/api/v1/auth/register`**
  - Payload: `{ "email", "password", "first_name", "last_name", "role", "license_number" }`
  - Action: Registers therapist or patient.
* **POST `/api/v1/auth/token`**
  - Payload: Standard Form URL Encoded (`username`, `password`)
  - Response: `{ "access_token": "jwt_string", "token_type": "bearer", "role": "patient|therapist" }`

### 5.2 Patient Management APIs
* **GET `/api/v1/patients/me`**
  - Response: Detailed Patient details, assigned therapist, profile information.
* **GET `/api/v1/therapist/patients`**
  - Role requirement: `therapist`
  - Response: Array of patient profiles associated with the therapist.

### 5.3 Exercise Session APIs
* **POST `/api/v1/sessions/`**
  - Payload: `{ "target_hand", "direction", "target_reps" }`
  - Response: Created session metadata.
* **PUT `/api/v1/sessions/{session_id}`**
  - Payload: Final statistics of the session (e.g. `completed_reps`, `full_rotations`, `partial_rotations`, `average_accuracy`, `duration_seconds`).
  - Response: Updated session confirmation.
* **POST `/api/v1/sessions/{session_id}/repetitions`**
  - Payload: Log single repetition parameters (`rep_number`, `max_angle`, `min_angle`, `average_accuracy`, `rotation_type`).

### 5.4 Analytics & PDF Export
* **GET `/api/v1/analytics/patient/{patient_id}`**
  - Response: Time-series accuracy rates, ROM improvements, active day statistics.
* **GET `/api/v1/sessions/{session_id}/report`**
  - Response: Triggers dynamic PDF generation and returns S3/cloud storage public URL or direct file stream.

---

## 6. Backend Folder Structure (FastAPI)

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                     # Entry point (initializes FastAPI, loads middlewares, includes routers)
│   ├── config.py                   # App settings (Pydantic BaseSettings), environment variables, paths
│   ├── database.py                 # SQLAlchemy engine, session maker, DB session dependency yield
│   ├── models.py                   # SQLAlchemy database schemas mapped to PostgreSQL tables
│   ├── schemas.py                  # Pydantic validation models for serialization/deserialization
│   ├── routes/                     # Router modules split by functional domains
│   │   ├── __init__.py
│   │   ├── auth.py                 # JWT generation, token endpoint, register logic
│   │   ├── patients.py             # User and profile endpoints
│   │   ├── sessions.py             # Session logging and rep storage
│   │   └── analytics.py            # Aggregate progress metrics and PDF generator trigger
│   └── ai/
│       ├── __init__.py
│       └── analyzer.py             # Server-side joint logic (angle processing, ROM calculator)
├── requirements.txt                # System dependency file
└── README.md                       # Local installation and run guidelines
```

---

## 7. AI Pose Detection & Rotation Tracking Workflow

The AI engine uses **MediaPipe Pose** landmarks to track three core joint joints:
- **Shoulder (Pivot/Reference)**: Joint ID 11 (Left Shoulder) or 12 (Right Shoulder)
- **Elbow (Center of Rotation)**: Joint ID 13 (Left Elbow) or 14 (Right Elbow)
- **Wrist (Orbiter)**: Joint ID 15 (Left Wrist) or 16 (Right Wrist)

### 7.1 Coordinate Frame Translation
To account for different patient heights, camera sizes, and distances:
1. Extract coordinates $(x, y)$ of the target shoulder ($S$), elbow ($E$), and wrist ($W$).
2. Translate coordinates to set the **Elbow** as the center coordinate origin:
   $$\vec{V}_{wrist} = W - E = (x_W - x_E, y_W - y_E)$$
   $$\vec{V}_{shoulder} = S - E = (x_S - x_E, y_S - y_E)$$
3. Normalize the magnitude of these vectors by the length of the forearm (elbow to wrist) to achieve scale-invariance:
   $$L_{forearm} = \|\vec{V}_{wrist}\| = \sqrt{(x_W - x_E)^2 + (y_W - y_E)^2}$$
   $$\hat{V}_{wrist} = \frac{\vec{V}_{wrist}}{L_{forearm}}$$

### 7.2 Rotation Angle Calculation
The current angle $\theta_t$ of the forearm in the 2D plane relative to the positive x-axis of the elbow origin is calculated at each frame $t$:
$$\theta_t = \text{atan2}(y_W - y_E, x_W - x_E) \times \frac{180}{\pi}$$
This yields an angle in range $[-180^\circ, +180^\circ]$, which maps cleanly to a linear scale $[0^\circ, 360^\circ]$:
$$\text{If } \theta_t < 0 \implies \theta_t = 360^\circ + \theta_t$$

### 7.3 Direction & Repetition Tracking (State Machine)
To avoid false triggers from noise, tremors, or shaking, the circle is split into 4 quadrants:
- **Q1**: $0^\circ \le \theta < 90^\circ$
- **Q2**: $90^\circ \le \theta < 180^\circ$
- **Q3**: $180^\circ \le \theta < 270^\circ$
- **Q4**: $270^\circ \le \theta < 360^\circ$

A rep-counter state machine tracks the transition through these quadrants.
```
           Clockwise Path: Q1 -> Q2 -> Q3 -> Q4 -> Q1 (Rep Complete)
       Anticlockwise Path: Q1 -> Q4 -> Q3 -> Q2 -> Q1 (Rep Complete)
```
- **Full Rotation (360°)**: Traversed all 4 quadrants in order.
- **Half Rotation (180°)**: Traversed 2 adjacent quadrants and then returned.
- **Accuracy Metric**: Measured by calculating how close the path is to a circle of radius $R$ (constant forearm length). The radial error $\sigma_r$ indicates accuracy:
  $$\text{Accuracy (\%)} = 100 \times \left(1 - \frac{|\text{Current Forearm Length} - \text{Expected Forearm Length}|}{\text{Expected Forearm Length}}\right)$$

---

## 8. Production-Ready System Architecture Diagram

```mermaid
graph TB
    subgraph Client Application
        Camera[Mobile / Laptop Camera] --> WebApp[Vite/Web App]
        MP_JS[MediaPipe JS Engine] <--> WebApp
        WebApp --> TTS[SpeechSynthesis Voice Engine]
    end

    subgraph API Gateway & Authentication
        Nginx[NGINX Reverse Proxy] <--> API_App[FastAPI Backend Server]
    end

    subgraph Application Services
        API_App --> AuthServ[JWT Auth Service]
        API_App --> AIServ[Python Pose Validator]
        API_App --> PDFServ[ReportLab PDF Generator]
    end

    subgraph Storage & Cache
        API_App <--> PostgreSQL[(PostgreSQL Database)]
        PDFServ --> S3[(Cloud Storage / S3)]
    end

    WebApp <--- HTTPS / REST ---> Nginx
```

---

## 9. Investor-Ready Compliance & Market Viability Highlights

### HIPAA & GDPR Regulatory Compliance Architecture
1. **Data Encryption**: All data is encrypted in transit using TLS 1.3, and all databases are encrypted at rest using AES-256 (AWS RDS KMS).
2. **Access Control**: Role-based access controls (RBAC) ensure that patient clinical records are visible *only* to their assigned therapists and authorized clinic admins.
3. **Audit Trails**: Full system audit logging tracks every query, update, and API request involving Patient Health Information (PHI) to comply with HIPAA audit policies.
4. **Data Minimization**: Video frames are processed *strictly on-device (client-side)*. No live video stream is transmitted to or stored on the backend, only numeric coordinates, angle statistics, and timestamps. This completely removes video interception liabilities!

### Market Viability & Investor Summary
- **The Problem**: Over 60% of physical therapy patients fail to complete their home exercise programs (HEPs) due to lack of feedback, boredom, and uncertainty about correct movements. Therapists have zero objective compliance tracking.
- **The Solution**: PhysioTrack AI turns standard webcams into medical-grade visual trackers. It increases patient engagement through real-time feedback and gives clinics data-driven validation to justify medical reimbursement.
- **Scalability**: High margins due to **on-device pose estimation** which removes the need for costly GPU cloud processing farms, keeping cloud server maintenance extremely low.
