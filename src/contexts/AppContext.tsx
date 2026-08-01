/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  PageRoute,
  Patient,
  PhysicalExercise,
  MedicalNotification,
  ExerciseSession,
} from '../types';
import {
  INITIAL_PATIENTS,
  PHYSICAL_EXERCISES,
  INITIAL_NOTIFICATIONS,
} from '../dummy/data';

interface AppContextType {
  currentRoute: PageRoute;
  setCurrentRoute: (route: PageRoute) => void;
  patients: Patient[];
  setPatients: React.Dispatch<React.SetStateAction<Patient[]>>;
  selectedPatient: Patient;
  setSelectedPatient: (patient: Patient) => void;

  notifications: MedicalNotification[];
  setNotifications: React.Dispatch<React.SetStateAction<MedicalNotification[]>>;
  exerciseLibrary: PhysicalExercise[];
  
  // Live Session State
  isSessionRunning: boolean;
  startSession: (exerciseId: string) => void;
  stopSession: (save?: boolean) => void;
  pauseSession: () => void;
  isSessionPaused: boolean;
  selectedExercise: PhysicalExercise;
  setSelectedExercise: (exercise: PhysicalExercise) => void;

  sessionReps: number;
  sessionMaxAngle: number;
  sessionMinAngle: number;
  sessionDuration: number;
  sessionQuality: number;
  voiceCoachInstruction: string;
  posturalAlertActive: boolean;
  calibrateSensors: () => Promise<void>;
  isCalibrating: boolean;

  // General Settings
  hospitalName: string;
  setHospitalName: (name: string) => void;
  clinicianName: string;
  setClinicianName: (name: string) => void;
  alertOnPosturalSway: boolean;
  setAlertOnPosturalSway: (val: boolean) => void;
  coachingVoiceEnabled: boolean;
  setCoachingVoiceEnabled: (val: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRoute, setCurrentRoute] = useState<PageRoute>('live-session');
  const [patients, setPatients] = useState<Patient[]>(INITIAL_PATIENTS);
  const [selectedPatient, setSelectedPatientInternal] = useState<Patient>(INITIAL_PATIENTS[0]);

  const [notifications, setNotifications] = useState<MedicalNotification[]>(INITIAL_NOTIFICATIONS);
  const [exerciseLibrary] = useState<PhysicalExercise[]>(PHYSICAL_EXERCISES);

  // General Hospital/Clinic Settings
  const [hospitalName, setHospitalName] = useState('St. Jude Medical Center');
  const [clinicianName, setClinicianName] = useState('Dr. Raymond Carver, DPT');
  const [alertOnPosturalSway, setAlertOnPosturalSway] = useState(true);
  const [coachingVoiceEnabled, setCoachingVoiceEnabled] = useState(true);

  // Live Session States
  const [isSessionRunning, setIsSessionRunning] = useState(false);
  const [isSessionPaused, setIsSessionPaused] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<PhysicalExercise>(PHYSICAL_EXERCISES[0]);
  const [sessionReps, setSessionReps] = useState(0);
  const [sessionMaxAngle, setSessionMaxAngle] = useState(0);
  const [sessionMinAngle, setSessionMinAngle] = useState(180);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [voiceCoachInstruction, setVoiceCoachInstruction] = useState('Press START to begin sensor tracking.');
  const [posturalAlertActive, setPosturalAlertActive] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const tickRef = useRef<NodeJS.Timeout | null>(null);
  const simulationTime = useRef(0);
  const prevRepPhaseRef = useRef(0);

  // Synchronize internal state with patient selections
  const setSelectedPatient = (patient: Patient) => {
    setSelectedPatientInternal(patient);
    // Auto-select their assigned exercise or default
    if (patient.assignedExercises && patient.assignedExercises.length > 0) {
      const assigned = PHYSICAL_EXERCISES.find(e => e.id === patient.assignedExercises[0].id);
      if (assigned) {
        setSelectedExercise(assigned);
      }
    }
  };

  // Sensor Calibration Simulation
  const calibrateSensors = async () => {
    setIsCalibrating(true);
    setVoiceCoachInstruction('Sensor calibration in progress. Please hold joint stationary...');
    
    // Simulate a multi-step calibration
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    setIsCalibrating(false);
    setVoiceCoachInstruction('Calibration completed. Sensors set to zero offset.');
    
    // Add success notification
    const newNotif: MedicalNotification = {
      id: 'n_cal_' + Date.now(),
      time: 'Just now',
      type: 'success',
      message: 'Wearable sensors ESP-001 & ESP-002 calibrated successfully.',
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  // Start Active Exercise Session
  const startSession = (exerciseId: string) => {
    const exercise = PHYSICAL_EXERCISES.find(e => e.id === exerciseId) || selectedExercise;
    setSelectedExercise(exercise);
    setIsSessionRunning(true);
    setIsSessionPaused(false);
    setSessionReps(0);
    setSessionMaxAngle(0);
    setSessionMinAngle(180);
    setSessionDuration(0);
    simulationTime.current = 0;
    prevRepPhaseRef.current = 0;
    setPosturalAlertActive(false);
    setVoiceCoachInstruction('Starting motion tracking. Begin your first movement.');

  };

  // Pause Active Exercise Session
  const pauseSession = () => {
    setIsSessionPaused(prev => !prev);
    setVoiceCoachInstruction(isSessionPaused ? 'Resuming motion tracking.' : 'Session paused.');
  };

  // Stop Session & Save
  // Stop Session & Save
  const stopSession = (stats?: any) => {
    setIsSessionRunning(false);
    setIsSessionPaused(false);

    if (timerRef.current) clearInterval(timerRef.current);
    if (tickRef.current) clearInterval(tickRef.current);

    // Support both the old (save boolean) and new (stats object) signatures
    const save = typeof stats === 'boolean' ? stats : true;
    const sessionData = typeof stats === 'object' ? stats : null;

    const finalDuration = sessionData ? sessionData.duration : sessionDuration;
    const finalReps = sessionData ? sessionData.reps : sessionReps;
    const finalMax = sessionData ? sessionData.maxAngle : sessionMaxAngle;
    const finalMin = sessionData ? sessionData.minAngle : (sessionMinAngle === 180 ? 0 : sessionMinAngle);
    const finalRom = sessionData ? sessionData.rom : (finalMax - finalMin);
    const finalActiveSide = sessionData?.activeSide || 'UNKNOWN';
    const finalQuality = sessionData?.quality || 100;
    
    // We must ALWAYS create a session object so the Summary screen can render it!
    const newSession: ExerciseSession = {
      id: 'S-' + (Date.now() % 100000),
      date: new Date().toISOString().split('T')[0],
      exerciseName: selectedExercise.name,
      duration: finalDuration,
      repsCompleted: finalReps,
      repsTarget: selectedExercise.reps,
      maxAngle: finalMax,
      minAngle: finalMin,
      rom: finalRom,
      qualityScore: finalQuality,
      painLevel: 2, 
      clinicianNotes: `Session completed on ${finalActiveSide} side. ROM achieved ${finalRom}° (Target: ${selectedExercise.targetAngle}°).`,
      averageAngle: 0,
      repData: []
    };

    if (save) {
      setLastCompletedSession(newSession);
      
      // Only append to patient history if they actually did reps
      if (finalReps > 0) {
        setPatients(prev =>
          prev.map(p => {
            if (p.id === selectedPatient.id) {
              const updatedRomHistory = [...p.romHistory];
              updatedRomHistory.push({
                date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                angle: finalMax,
                targetAngle: selectedExercise.targetAngle,
                painLevel: 2,
              });

              const newProgress = Math.min(100, Math.round(p.progress + (finalMax >= selectedExercise.targetAngle ? 3 : 1)));

              const updatedPatient: Patient = {
                ...p,
                sessions: [newSession, ...p.sessions],
                romHistory: updatedRomHistory,
                progress: newProgress,
                lastVisit: new Date().toISOString().split('T')[0],
              };

              setTimeout(() => setSelectedPatientInternal(updatedPatient), 0);
              return updatedPatient;
            }
            return p;
          })
        );

        const newNotif: MedicalNotification = {
          id: 'n_comp_' + Date.now(),
          time: 'Just now',
          type: 'success',
          message: `${selectedPatient.name} completed ${selectedExercise.name} session with ${finalReps} reps. ROM: ${finalRom}°.`,
          read: false,
          patientId: selectedPatient.id,
        };
        setNotifications(prev => [newNotif, ...prev]);
      }
    }

    setVoiceCoachInstruction('Session ended. Telemetry saved to patient clinical log.');
  };

  // Run Session Timer & Telemetry Tick Generator
  useEffect(() => {
    if (isSessionRunning && !isSessionPaused) {
      // 1. Session clock timer (1s)
      timerRef.current = setInterval(() => {
        setSessionDuration(prev => prev + 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isSessionRunning, isSessionPaused, selectedExercise, sessionReps, alertOnPosturalSway, coachingVoiceEnabled, sessionMaxAngle]);

  return (
    <AppContext.Provider
      value={{
        currentRoute,
        setCurrentRoute,
        patients,
        setPatients,
        selectedPatient,
        setSelectedPatient,
        notifications,
        setNotifications,
        exerciseLibrary,
        
        // Live Session
        isSessionRunning,
        isSessionPaused,
        startSession,
        stopSession,
        pauseSession,
        selectedExercise,
        setSelectedExercise,
        sessionReps,
        sessionMaxAngle,
        sessionMinAngle,
        sessionDuration,
        sessionQuality: Math.round(90 - (posturalAlertActive ? 15 : 0)),
        voiceCoachInstruction,
        posturalAlertActive,
        calibrateSensors,
        isCalibrating,

        // Settings
        hospitalName,
        setHospitalName,
        clinicianName,
        setClinicianName,
        alertOnPosturalSway,
        setAlertOnPosturalSway,
        coachingVoiceEnabled,
        setCoachingVoiceEnabled,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
