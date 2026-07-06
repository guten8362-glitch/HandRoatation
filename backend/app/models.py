import uuid
from sqlalchemy import Column, String, Integer, Float, Date, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    role = Column(String(20), nullable=False) # 'patient' or 'therapist'
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    therapist_profile = relationship("Therapist", back_populates="user", uselist=False)
    patient_profile = relationship("Patient", back_populates="user", uselist=False)


class Therapist(Base):
    __tablename__ = "therapists"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    license_number = Column(String(100), unique=True, nullable=False)
    specialization = Column(String(150), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="therapist_profile")
    patients = relationship("Patient", back_populates="therapist")


class Patient(Base):
    __tablename__ = "patients"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    therapist_id = Column(String(36), ForeignKey("therapists.id", ondelete="SET NULL"), nullable=True)
    date_of_birth = Column(Date, nullable=True)
    injury_details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="patient_profile")
    therapist = relationship("Therapist", back_populates="patients")
    sessions = relationship("ExerciseSession", back_populates="patient", cascade="all, delete-orphan")
    badges = relationship("AchievementBadge", back_populates="patient", cascade="all, delete-orphan")


class ExerciseSession(Base):
    __tablename__ = "exercise_sessions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    target_hand = Column(String(10), nullable=False) # 'left' or 'right'
    direction = Column(String(20), nullable=False) # 'clockwise', 'anticlockwise', 'both'
    target_reps = Column(Integer, nullable=False)
    completed_reps = Column(Integer, nullable=False, default=0)
    full_rotations = Column(Integer, nullable=False, default=0)
    partial_rotations = Column(Integer, nullable=False, default=0)
    average_accuracy = Column(Float, default=0.0)
    duration_seconds = Column(Integer, nullable=False, default=0)
    therapist_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="sessions")
    repetition_logs = relationship("RepetitionLog", back_populates="session", cascade="all, delete-orphan")


class RepetitionLog(Base):
    __tablename__ = "repetition_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String(36), ForeignKey("exercise_sessions.id", ondelete="CASCADE"), nullable=False)
    rep_number = Column(Integer, nullable=False)
    max_angle = Column(Float, nullable=False)
    min_angle = Column(Float, nullable=False)
    average_accuracy = Column(Float, nullable=False)
    rotation_type = Column(String(15), nullable=False) # 'full' or 'partial'
    completed_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    session = relationship("ExerciseSession", back_populates="repetition_logs")


class AchievementBadge(Base):
    __tablename__ = "achievement_badges"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    patient_id = Column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    badge_type = Column(String(50), nullable=False) # e.g. 'perfect_accuracy', 'streak_5_days'
    awarded_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    patient = relationship("Patient", back_populates="badges")
