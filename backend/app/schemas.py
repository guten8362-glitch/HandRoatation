from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class AcknowledgementBase(BaseModel):
    acknowledged_by: str
    comments: Optional[str] = None

class AcknowledgementCreate(AcknowledgementBase):
    event_id: int

class Acknowledgement(AcknowledgementBase):
    id: int
    event_id: int
    acknowledged_at: datetime

    class Config:
        from_attributes = True

class EventBase(BaseModel):
    bed_id: str
    type: str
    description: str
    severity: str
    snapshot: Optional[str] = None

class EventCreate(EventBase):
    pass

class Event(EventBase):
    id: int
    timestamp: datetime
    acknowledged: bool
    acknowledgement: Optional[Acknowledgement] = None

    class Config:
        from_attributes = True

class CalibrationROI(BaseModel):
    bed_id: str
    roi_polygon: list[tuple[float, float]] # List of normalized (x, y) coordinates
