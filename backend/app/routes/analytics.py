import io
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.routes.auth import get_current_user
from app import models, schemas

# ReportLab imports for PDF generation
try:
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors
    REPORTLAB_AVAILABLE = True
except ImportError:
    REPORTLAB_AVAILABLE = False

router = APIRouter(tags=["Analytics & Reporting"])

@router.get("/analytics/patient/{patient_id}", response_model=schemas.PatientAnalytics)
def get_patient_analytics(
    patient_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify access permission
    if current_user.role == "patient":
        patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
        if patient.id != patient_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to other patient profiles.")
    
    patient = db.query(models.Patient).filter(models.Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")
        
    sessions = db.query(models.ExerciseSession)\
        .filter(models.ExerciseSession.patient_id == patient_id)\
        .order_by(models.ExerciseSession.created_at.asc())\
        .all()
        
    badges = db.query(models.AchievementBadge).filter(models.AchievementBadge.patient_id == patient_id).all()
    badge_list = [b.badge_type for b in badges]
    
    total_sessions = len(sessions)
    if total_sessions == 0:
        return schemas.PatientAnalytics(
            patient_id=patient_id,
            compliance_rate=0.0,
            overall_avg_accuracy=0.0,
            total_active_minutes=0.0,
            total_reps_completed=0,
            session_history=[],
            improvements_trend="No exercises completed yet.",
            badges=badge_list
        )
        
    # Summarize stats
    completed_reps = sum(s.completed_reps for s in sessions)
    target_reps = sum(s.target_reps for s in sessions)
    total_accuracy = sum(s.average_accuracy for s in sessions)
    total_duration = sum(s.duration_seconds for s in sessions)
    
    compliance = (completed_reps / target_reps * 100) if target_reps > 0 else 100.0
    if compliance > 100:
        compliance = 100.0
        
    avg_accuracy = total_accuracy / total_sessions
    active_minutes = total_duration / 60.0
    
    # Map session histories
    history = []
    for s in sessions:
        history.append({
            "id": s.id,
            "date": s.created_at.strftime("%Y-%m-%d"),
            "accuracy": round(s.average_accuracy, 1),
            "completed_reps": s.completed_reps,
            "target_reps": s.target_reps,
            "full_rotations": s.full_rotations,
            "partial_rotations": s.partial_rotations
        })
        
    # Analyze ROM improvements trend
    trend = "Stable range of motion."
    if total_sessions > 1:
        first_half = sum(s.average_accuracy for s in sessions[:total_sessions//2]) / (total_sessions//2)
        second_half = sum(s.average_accuracy for s in sessions[total_sessions//2:]) / (total_sessions - total_sessions//2)
        diff = second_half - first_half
        if diff > 1.0:
            trend = f"Upward trend of +{round(diff, 1)}% motion accuracy and coordination over the last {total_sessions} sessions."
        elif diff < -1.0:
            trend = f"Slight decrease of {round(diff, 1)}% in motion accuracy. Recommend shorter sessions with smaller ranges."
        else:
            trend = "Maintained consistent movement range and stability throughout training."

    return schemas.PatientAnalytics(
        patient_id=patient_id,
        compliance_rate=round(compliance, 1),
        overall_avg_accuracy=round(avg_accuracy, 1),
        total_active_minutes=round(active_minutes, 1),
        total_reps_completed=completed_reps,
        session_history=history,
        improvements_trend=trend,
        badges=badge_list
    )

@router.get("/sessions/{session_id}/report")
def download_session_pdf(
    session_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = db.query(models.ExerciseSession).filter(models.ExerciseSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
        
    patient = db.query(models.Patient).filter(models.Patient.id == session.patient_id).first()
    user_info = db.query(models.User).filter(models.User.id == patient.user_id).first()
    
    if not REPORTLAB_AVAILABLE:
        # Fallback to plain text if reportlab is not installed
        buf = io.BytesIO()
        text_data = f"PHYSIOTRACK AI REPORT\nSession ID: {session.id}\nPatient: {user_info.first_name} {user_info.last_name}\nDate: {session.created_at}\nTotal Reps: {session.completed_reps}\nFull Rotations: {session.full_rotations}\nPartial Rotations: {session.partial_rotations}\nAverage Accuracy: {session.average_accuracy}%\nDuration: {session.duration_seconds}s\nNotes: {session.therapist_notes or 'None'}"
        buf.write(text_data.encode('utf-8'))
        buf.seek(0)
        return StreamingResponse(buf, media_type="text/plain", headers={"Content-Disposition": f"attachment;filename=report_{session_id}.txt"})
        
    # Setup PDF buffer
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=letter,
        rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40
    )
    
    styles = getSampleStyleSheet()
    
    # Custom Styles matching clean teal/blue clinical theme
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=colors.HexColor('#0D9488'), # Brand Teal
        spaceAfter=15
    )
    
    h2_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=colors.HexColor('#1E293B'), # Slate Blue
        spaceBefore=15,
        spaceAfter=10
    )
    
    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10.5,
        textColor=colors.HexColor('#0F172A'),
        leading=14
    )
    
    story = []
    
    # Title & Header
    story.append(Paragraph("PhysioTrack AI - Exercise Performance Report", title_style))
    story.append(Paragraph(f"Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", styles['Italic']))
    story.append(Spacer(1, 15))
    
    # Patient Info Table
    info_data = [
        [Paragraph("<b>Patient Name:</b>", body_style), Paragraph(f"{user_info.first_name} {user_info.last_name}", body_style),
         Paragraph("<b>Therapist:</b>", body_style), Paragraph("Dr. Emily Carter, PT", body_style)],
        [Paragraph("<b>Session Date:</b>", body_style), Paragraph(session.created_at.strftime("%B %d, %Y (%H:%M)"), body_style),
         Paragraph("<b>Target Hand:</b>", body_style), Paragraph(session.target_hand.capitalize(), body_style)]
    ]
    t_info = Table(info_data, colWidths=[100, 160, 80, 160])
    t_info.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE')
    ]))
    story.append(t_info)
    story.append(Spacer(1, 20))
    
    # Session Metrics Section
    story.append(Paragraph("Exercise Metrics", h2_style))
    metrics_data = [
        ["Metric", "Target", "Completed", "Full Circles (360°)", "Partial (ROM)", "Average Accuracy"],
        ["Hand Rotation", str(session.target_reps), str(session.completed_reps), str(session.full_rotations), str(session.partial_rotations), f"{round(session.average_accuracy, 1)}%"]
    ]
    t_metrics = Table(metrics_data, colWidths=[110, 60, 80, 120, 80, 90])
    t_metrics.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0284C7')), # Sky Blue Header
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE')
    ]))
    # Quick text formatting fix for ReportLab headers
    for i in range(len(metrics_data[0])):
        t_metrics.setStyle(TableStyle([('TEXTCOLOR', (i,0), (i,0), colors.white)]))
    story.append(t_metrics)
    story.append(Spacer(1, 20))
    
    # Active Duration & Clinical Notes
    story.append(Paragraph("Clinical Analysis", h2_style))
    minutes = session.duration_seconds // 60
    seconds = session.duration_seconds % 60
    
    notes = session.therapist_notes if session.therapist_notes else "No notes provided by therapist. Exercises completed with standard circular rotation guidelines."
    
    notes_data = [
        [Paragraph(f"<b>Session Duration:</b> {minutes}m {seconds}s", body_style)],
        [Paragraph("<b>Therapist Evaluation:</b>", body_style)],
        [Paragraph(notes, body_style)]
    ]
    t_notes = Table(notes_data, colWidths=[540])
    t_notes.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F1F5F9')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('PADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,1), (-1,1), 2)
    ]))
    story.append(t_notes)
    
    # Footer Signatures
    story.append(Spacer(1, 40))
    sig_data = [
        ["________________________", "________________________"],
        ["Patient Signature", "Therapist Signature"]
    ]
    t_sig = Table(sig_data, colWidths=[270, 270])
    t_sig.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('FONTNAME', (0,1), (-1,1), 'Helvetica-Bold'),
        ('TEXTCOLOR', (0,0), (-1,-1), colors.HexColor('#64748B'))
    ]))
    story.append(t_sig)
    
    # Build Document
    doc.build(story)
    buf.seek(0)
    
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=PhysioTrack_Report_{session.id}.pdf"}
    )
