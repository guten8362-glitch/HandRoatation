from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.routes.auth import get_current_user
from app import models, schemas

router = APIRouter(tags=["Patients & Therapist Directory"])

@router.get("/patients/me", response_model=schemas.PatientResponse)
def get_patient_profile(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not a registered patient."
        )
    
    patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found."
        )
    return patient

@router.get("/therapist/patients", response_model=List[schemas.PatientSummary])
def get_therapist_patients(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "therapist":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only therapists can view the patient directory."
        )
    
    therapist = db.query(models.Therapist).filter(models.Therapist.user_id == current_user.id).first()
    if not therapist:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Therapist profile not found."
        )
        
    patients = db.query(models.Patient).filter(models.Patient.therapist_id == therapist.id).all()
    
    summaries = []
    for pat in patients:
        # Calculate summary statistics for each patient
        sessions = db.query(models.ExerciseSession).filter(models.ExerciseSession.patient_id == pat.id).all()
        
        total_sessions = len(sessions)
        avg_accuracy = 0.0
        completed_reps = 0
        target_reps = 0
        last_date = None
        
        if total_sessions > 0:
            avg_accuracy = sum(s.average_accuracy for s in sessions) / total_sessions
            completed_reps = sum(s.completed_reps for s in sessions)
            target_reps = sum(s.target_reps for s in sessions)
            last_date = max(s.created_at for s in sessions)
            
        compliance = (completed_reps / target_reps * 100) if target_reps > 0 else 100.0
        if compliance > 100:
            compliance = 100.0

        user_info = db.query(models.User).filter(models.User.id == pat.user_id).first()

        summaries.append(
            schemas.PatientSummary(
                id=pat.id,
                first_name=user_info.first_name if user_info else "Unknown",
                last_name=user_info.last_name if user_info else "User",
                email=user_info.email if user_info else "unknown@email.com",
                injury_details=pat.injury_details,
                compliance_score=round(compliance, 1),
                average_accuracy=round(avg_accuracy, 1),
                total_sessions=total_sessions,
                last_session_date=last_date
            )
        )
        
    return summaries

@router.put("/patients/{patient_id}/assign-therapist")
def assign_therapist(patient_id: str, therapist_id: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "therapist":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only therapists can assign or claim patients."
        )
    
    patient = db.query(models.Patient).filter(models.Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
        
    therapist = db.query(models.Therapist).filter(models.Therapist.id == therapist_id).first()
    if not therapist:
        raise HTTPException(status_code=404, detail="Therapist not found.")
        
    patient.therapist_id = therapist.id
    db.commit()
    return {"message": f"Patient successfully assigned to Therapist {therapist.user.first_name} {therapist.user.last_name}"}
