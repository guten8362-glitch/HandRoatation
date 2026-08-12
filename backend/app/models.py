import datetime
from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean, ForeignKey, Float
from sqlalchemy.orm import relationship
from .database import Base

class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    bed_id = Column(String(50), default="Bed-01", index=True)
    patient_id = Column(String(50), default="PT-9042", index=True)
    type = Column(String(50), index=True)          # BED_EXIT, OXYGEN_REMOVED, NEBULIZER_REMOVED, IV_TOUCHING, IV_GRIPPING, IV_REMOVAL_ATTEMPT, CRITICAL
    description = Column(String(255))
    severity = Column(String(50))                  # LOW, MEDIUM, HIGH, CRITICAL
    confidence = Column(Float, default=0.95)
    snapshot = Column(Text, nullable=True)         # Base64 image
    clip_url = Column(String(255), nullable=True)  # Path to saved 20s MP4 video clip
    acknowledged = Column(Boolean, default=False)
    metadata_json = Column(Text, nullable=True)

    acknowledgement = relationship("Acknowledgement", back_populates="event", uselist=False, cascade="all, delete-orphan")

class Acknowledgement(Base):
    __tablename__ = "acknowledgements"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"), unique=True)
    acknowledged_by = Column(String(100))
    acknowledged_at = Column(DateTime, default=datetime.datetime.utcnow)
    comments = Column(String(255), nullable=True)

    event = relationship("Event", back_populates="acknowledgement")
