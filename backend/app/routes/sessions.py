from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.routes.auth import get_current_user
from app import models, schemas

router = APIRouter(prefix="/sessions", tags=["Exercise Sessions"])

@router.post("/", response_model=schemas.ExerciseSessionResponse, status_code=status.HTTP_201_CREATED)
def create_exercise_session(
    session_in: schemas.ExerciseSessionCreate, 
    current_user: models.User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients can start an exercise session."
        )
    
    patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient profile not found.")
        
    db_session = models.ExerciseSession(
        patient_id=patient.id,
        target_hand=session_in.target_hand,
        direction=session_in.direction,
        target_reps=session_in.target_reps,
        completed_reps=0,
        full_rotations=0,
        partial_rotations=0,
        average_accuracy=0.0,
        duration_seconds=0
    )
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session

@router.put("/{session_id}", response_model=schemas.ExerciseSessionResponse)
def update_exercise_session(
    session_id: str,
    session_update: schemas.ExerciseSessionUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_session = db.query(models.ExerciseSession).filter(models.ExerciseSession.id == session_id).first()
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found.")
        
    # Security check: Either the owning patient or their therapist can update
    patient = db.query(models.Patient).filter(models.Patient.id == db_session.patient_id).first()
    if current_user.role == "patient" and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this session.")
        
    # Check therapist authorization
    if current_user.role == "therapist":
        therapist = db.query(models.Therapist).filter(models.Therapist.user_id == current_user.id).first()
        if patient.therapist_id != therapist.id:
            raise HTTPException(status_code=403, detail="You are not the therapist assigned to this patient.")

    # Update values
    db_session.completed_reps = session_update.completed_reps
    db_session.full_rotations = session_update.full_rotations
    db_session.partial_rotations = session_update.partial_rotations
    db_session.average_accuracy = session_update.average_accuracy
    db_session.duration_seconds = session_update.duration_seconds
    if session_update.therapist_notes is not None:
        db_session.therapist_notes = session_update.therapist_notes
        
    db.commit()
    db.refresh(db_session)
    return db_session

@router.post("/{session_id}/repetitions", response_model=schemas.RepetitionLogResponse, status_code=status.HTTP_201_CREATED)
def log_session_repetition(
    session_id: str,
    rep_in: schemas.RepetitionLogCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_session = db.query(models.ExerciseSession).filter(models.ExerciseSession.id == session_id).first()
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found.")
        
    # Log individual repetition
    db_rep = models.RepetitionLog(
        session_id=session_id,
        rep_number=rep_in.rep_number,
        max_angle=rep_in.max_angle,
        min_angle=rep_in.min_angle,
        average_accuracy=rep_in.average_accuracy,
        rotation_type=rep_in.rotation_type
    )
    db.add(db_rep)
    db.commit()
    db.refresh(db_rep)
    return db_rep

@router.get("/{session_id}", response_model=schemas.ExerciseSessionResponse)
def get_exercise_session(
    session_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_session = db.query(models.ExerciseSession).filter(models.ExerciseSession.id == session_id).first()
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return db_session

@router.get("/patient/{patient_id}", response_model=List[schemas.ExerciseSessionResponse])
def get_patient_session_history(
    patient_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify access permission
    if current_user.role == "patient":
        patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
        if patient.id != patient_id:
            raise HTTPException(status_code=403, detail="Access denied to other patient profiles.")
    
    sessions = db.query(models.ExerciseSession)\
        .filter(models.ExerciseSession.patient_id == patient_id)\
        .order_by(models.ExerciseSession.created_at.desc())\
        .all()
    return sessions
