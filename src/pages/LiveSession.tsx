import React, { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import { useVision } from '../contexts/VisionContext';
import { AnimatePresence } from 'motion/react';

// Import Wizard Steps
import { ExerciseSelection } from '../components/assessment/ExerciseSelection';
import { ExerciseInfo } from '../components/assessment/ExerciseInfo';
import { ExerciseDemo } from '../components/assessment/ExerciseDemo';
import { PatientPositioning } from '../components/assessment/PatientPositioning';
import { Calibration } from '../components/assessment/Calibration';
import { LiveExerciseView } from '../components/assessment/LiveExerciseView';
import { ExerciseSummary } from '../components/assessment/ExerciseSummary';
import { ClinicalApiService } from '../services/ClinicalApiService';

enum AssessmentStep {
  SELECTION = 'SELECTION',
  INFO = 'INFO',
  DEMO = 'DEMO',
  POSITIONING = 'POSITIONING',
  CALIBRATION = 'CALIBRATION',
  LIVE = 'LIVE',
  SUMMARY = 'SUMMARY'
}

export const LiveSession: React.FC = () => {
  const [step, setStep] = useState<AssessmentStep>(AssessmentStep.SELECTION);
  const { 
    startSession, 
    stopSession, 
    sessionDuration,
    lastCompletedSession,
    setLastCompletedSession,
    setCurrentRoute,
    selectedPatientId,
    selectedExercise
  } = useApp();
  
  const { isConnected, payload, setExercise } = useVision();

  // If a session finishes and we have a lastCompletedSession, auto-route to SUMMARY
  useEffect(() => {
    if (lastCompletedSession && step === AssessmentStep.LIVE) {
      setStep(AssessmentStep.SUMMARY);
    }
  }, [lastCompletedSession, step]);

  const handleStopSession = async () => {
    if (payload && selectedPatientId) {
      const sessionData = {
        patient_id: selectedPatientId,
        overall_score: payload.quality, // use average quality as overall score for now
        assessments: [{
          exercise_name: selectedExercise?.name || 'Unknown',
          duration: sessionDuration,
          rom: payload.rom,
          max_angle: payload.maximumAngle,
          min_angle: payload.minimumAngle,
          avg_angle: (payload.maximumAngle + payload.minimumAngle) / 2, // approximation
          quality_score: payload.quality,
          compensation_events: payload.compensation ? 1 : 0, // simple count for now
          reps: payload.repCount,
          speed: 'Normal',
          feedback_summary: payload.feedback
        }]
      };
      
      try {
        await ClinicalApiService.createSession(sessionData);
      } catch (e) {
        console.error("Failed to save session to DB:", e);
      }

      stopSession({
        duration: sessionDuration,
        reps: payload.repCount,
        maxAngle: payload.maximumAngle,
        minAngle: payload.minimumAngle,
        rom: payload.rom,
        quality: payload.quality,
        repData: [],
        activeSide: payload.activeSide
      });
    } else {
      stopSession();
    }
  };

  const renderStep = () => {
    switch (step) {
      case AssessmentStep.SELECTION:
        return (
          <ExerciseSelection 
            onSelect={async (exercise) => {
              if (exercise) {
                await setExercise(exercise.name);
              }
              startSession();
              setStep(AssessmentStep.LIVE);
            }} 
          />
        );
      case AssessmentStep.INFO:
        return (
          <ExerciseInfo 
            onNext={() => setStep(AssessmentStep.DEMO)}
            onBack={() => setStep(AssessmentStep.SELECTION)}
          />
        );
      case AssessmentStep.DEMO:
        return (
          <ExerciseDemo 
            onNext={() => setStep(AssessmentStep.POSITIONING)}
            onBack={() => setStep(AssessmentStep.INFO)}
          />
        );
      case AssessmentStep.POSITIONING:
        return (
          <PatientPositioning 
            onNext={async () => {
              if (selectedExercise) {
                await setExercise(selectedExercise.name);
              }
              startSession(); // Starts timer and global state
              setStep(AssessmentStep.LIVE);
            }}
            onBack={() => setStep(AssessmentStep.SELECTION)}
          />
        );
      case AssessmentStep.CALIBRATION:
        return (
          <Calibration 
            onComplete={() => {
              startSession(); // Starts timer and global state
              setStep(AssessmentStep.LIVE);
            }}
            onBack={() => setStep(AssessmentStep.POSITIONING)}
          />
        );
      case AssessmentStep.LIVE:
        return (
          <LiveExerciseView 
            onComplete={handleStopSession}
          />
        );
      case AssessmentStep.SUMMARY:
        return (
          <ExerciseSummary 
            onRepeat={() => {
              setLastCompletedSession(null);
              setStep(AssessmentStep.POSITIONING);
            }}
            onNextExercise={() => {
              setLastCompletedSession(null);
              setStep(AssessmentStep.SELECTION);
            }}
            onFinish={() => {
              setLastCompletedSession(null);
              setCurrentRoute('dashboard');
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="h-full w-full relative">
      <AnimatePresence mode="wait">
        {/* We use a key to ensure framer-motion unmounts and animates the new step */}
        <React.Fragment key={step}>
          {renderStep()}
        </React.Fragment>
      </AnimatePresence>
    </div>
  );
};
