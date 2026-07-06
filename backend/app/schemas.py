from pydantic import BaseModel, EmailStr
from datetime import date, datetime
from typing import Optional, List

# Token schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None
    user_id: Optional[str] = None

# User schemas
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: str

class UserCreate(UserBase):
    password: str
    license_number: Optional[str] = None
    specialization: Optional[str] = None
    date_of_birth: Optional[date] = None
    injury_details: Optional[str] = None

class UserResponse(UserBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

# Therapist schemas
class TherapistResponse(BaseModel):
    id: str
    license_number: str
    specialization: Optional[str]
    user: UserResponse

    class Config:
        from_attributes = True

# Patient schemas
class PatientBase(BaseModel):
    date_of_birth: Optional[date] = None
    injury_details: Optional[str] = None

class PatientCreate(PatientBase):
    user_id: str
    therapist_id: Optional[str] = None

class PatientResponse(PatientBase):
    id: str
    user_id: str
    therapist_id: Optional[str]
    user: UserResponse

    class Config:
        from_attributes = True

class PatientSummary(BaseModel):
    id: str
    first_name: str
    last_name: str
    email: EmailStr
    injury_details: Optional[str]
    compliance_score: float  # Percentage of sessions completed out of target
    average_accuracy: float
    total_sessions: int
    last_session_date: Optional[datetime]

    class Config:
        from_attributes = True

# RepetitionLog schemas
class RepetitionLogCreate(BaseModel):
    rep_number: int
    max_angle: float
    min_angle: float
    average_accuracy: float
    rotation_type: str

class RepetitionLogResponse(RepetitionLogCreate):
    id: str
    session_id: str
    completed_at: datetime

    class Config:
        from_attributes = True

# ExerciseSession schemas
class ExerciseSessionCreate(BaseModel):
    target_hand: str
    direction: str
    target_reps: int

class ExerciseSessionUpdate(BaseModel):
    completed_reps: int
    full_rotations: int
    partial_rotations: int
    average_accuracy: float
    duration_seconds: int
    therapist_notes: Optional[str] = None

class ExerciseSessionResponse(BaseModel):
    id: str
    patient_id: str
    target_hand: str
    direction: str
    target_reps: int
    completed_reps: int
    full_rotations: int
    partial_rotations: int
    average_accuracy: float
    duration_seconds: int
    therapist_notes: Optional[str]
    created_at: datetime
    repetition_logs: List[RepetitionLogResponse] = []

    class Config:
        from_attributes = True

# AchievementBadge schemas
class AchievementBadgeResponse(BaseModel):
    id: str
    patient_id: str
    badge_type: str
    awarded_at: datetime

    class Config:
        from_attributes = True

# Analytics Response
class PatientAnalytics(BaseModel):
    patient_id: str
    compliance_rate: float
    overall_avg_accuracy: float
    total_active_minutes: float
    total_reps_completed: int
    session_history: List[dict] # {date, accuracy, completed_reps, target_reps}
    improvements_trend: str # e.g. "Upward trend of +4.5% accuracy over the last 5 sessions"
    badges: List[str]
