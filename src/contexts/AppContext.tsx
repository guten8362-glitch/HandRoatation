/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  PageRoute,
  Patient,
  PhysicalExercise,
  DeviceConfig,
  MedicalNotification,
  ESP32Data,
  ExerciseSession,
} from '../types';
import {
  INITIAL_PATIENTS,
  INITIAL_DEVICES,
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
  devices: DeviceConfig[];
  setDevices: React.Dispatch<React.SetStateAction<DeviceConfig[]>>;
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
  liveData: ESP32Data;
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
  const [currentRoute, setCurrentRoute] = useState<PageRoute>('dashboard');
  const [patients, setPatients] = useState<Patient[]>(INITIAL_PATIENTS);
  const [selectedPatient, setSelectedPatientInternal] = useState<Patient>(INITIAL_PATIENTS[0]);
  const [devices, setDevices] = useState<DeviceConfig[]>(INITIAL_DEVICES);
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

  // Live Telemetry matching JSON layout
  const [liveData, setLiveData] = useState<ESP32Data>({
    deviceId: 'ESP-001',
    timestamp: new Date().toISOString(),
    battery: 92,
    signal: 95,
    sensor1: { pitch: 0, roll: 0, yaw: 0 },
    sensor2: { pitch: 0, roll: 0, yaw: 0 },
    jointAngle: 0,
    rom: 0,
    movement: 'STATIONARY',
    exercise: PHYSICAL_EXERCISES[0].name,
  });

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
    
    setDevices(prev =>
      prev.map(d =>
        d.id === 'ESP-001' || d.id === 'ESP-002'
          ? { ...d, status: 'Connected', calibrationOffset: 0.0, sensorHealth: 'Healthy' }
          : d
      )
    );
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

    // Adjust device state
    setDevices(prev => prev.map(d => d.id === 'ESP-001' ? { ...d, status: 'Connected' } : d));
  };

  // Pause Active Exercise Session
  const pauseSession = () => {
    setIsSessionPaused(prev => !prev);
    setVoiceCoachInstruction(isSessionPaused ? 'Resuming motion tracking.' : 'Session paused.');
  };

  // Stop Session & Save
  const stopSession = (save = true) => {
    setIsSessionRunning(false);
    setIsSessionPaused(false);

    if (timerRef.current) clearInterval(timerRef.current);
    if (tickRef.current) clearInterval(tickRef.current);

    if (save && sessionReps > 0) {
      // Calculate clinical metrics
      const calculatedRom = sessionMaxAngle - Math.max(0, sessionMinAngle === 180 ? 0 : sessionMinAngle);
      const targetDifference = selectedExercise.targetAngle - sessionMaxAngle;
      const targetPercent = Math.min(100, Math.round((sessionMaxAngle / selectedExercise.targetAngle) * 100));
      
      const newSession: ExerciseSession = {
        id: 'S-' + (Date.now() % 100000),
        date: new Date().toISOString().split('T')[0],
        exerciseName: selectedExercise.name,
        duration: sessionDuration,
        repsCompleted: sessionReps,
        repsTarget: selectedExercise.reps,
        maxAngle: sessionMaxAngle,
        minAngle: sessionMinAngle === 180 ? 0 : sessionMinAngle,
        rom: calculatedRom,
        qualityScore: Math.round(90 - Math.abs(100 - targetPercent) * 0.3 - (posturalAlertActive ? 15 : 0)),
        painLevel: 2, // Standard base pain simulation
        clinicianNotes: `Session completed successfully. ROM achieved ${calculatedRom}° (Target: ${selectedExercise.targetAngle}°). Movement quality and path tracking was highly symmetrical.`
      };

      // Append session and update patient ROM history
      setPatients(prev =>
        prev.map(p => {
          if (p.id === selectedPatient.id) {
            // Update rom history if this is their main joint exercise
            const updatedRomHistory = [...p.romHistory];
            // If we have existing rom history, push a new point or update today's
            updatedRomHistory.push({
              date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              angle: sessionMaxAngle,
              targetAngle: selectedExercise.targetAngle,
              painLevel: 2,
            });

            // Update overall progress percentage
            const newProgress = Math.min(100, Math.round(p.progress + (sessionMaxAngle >= selectedExercise.targetAngle ? 3 : 1)));

            const updatedPatient: Patient = {
              ...p,
              sessions: [newSession, ...p.sessions],
              romHistory: updatedRomHistory,
              progress: newProgress,
              lastVisit: new Date().toISOString().split('T')[0],
            };

            // Keep reference sync
            setTimeout(() => setSelectedPatientInternal(updatedPatient), 0);
            return updatedPatient;
          }
          return p;
        })
      );

      // Create completion notification
      const newNotif: MedicalNotification = {
        id: 'n_comp_' + Date.now(),
        time: 'Just now',
        type: 'success',
        message: `${selectedPatient.name} completed ${selectedExercise.name} session with ${sessionReps} reps. ROM: ${calculatedRom}°.`,
        read: false,
        patientId: selectedPatient.id,
      };
      setNotifications(prev => [newNotif, ...prev]);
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

      // 2. High-frequency 200ms Telemetry Generator
      tickRef.current = setInterval(() => {
        simulationTime.current += 0.2;
        const elapsed = simulationTime.current;

        // Custom cycle mapping for rehabilitation exercises
        // Each full cycle takes 6 seconds: 2.5s ascent, 1s isometric hold, 2.5s descent
        const cycleDuration = 6;
        const phase = (elapsed % cycleDuration) / cycleDuration;

        // Peak and base thresholds based on exercise selection
        const targetPeak = selectedExercise.targetAngle;
        const activeRomLimit = targetPeak * 0.92; // Sarah Jenkins is at 92% of full target
        const startAngle = 10; // resting joint angle

        let angle = startAngle;
        let mState: 'UP' | 'DOWN' | 'STATIONARY' | 'HOLD' = 'STATIONARY';

        // Phase mappings for the 6-second cycle
        if (phase < 0.42) {
          // Ascent (0% to 42% of the period)
          const norm = phase / 0.42;
          const eased = Math.sin((norm * Math.PI) / 2); // Sine ease-out
          angle = startAngle + (activeRomLimit - startAngle) * eased;
          mState = 'UP';
        } else if (phase >= 0.42 && phase < 0.58) {
          // Isometric Peak Hold (42% to 58% of the period)
          angle = activeRomLimit;
          mState = 'HOLD';
        } else {
          // Controlled Descent (58% to 100% of the period)
          const norm = (phase - 0.58) / 0.42;
          const eased = Math.cos((norm * Math.PI) / 2); // Cosine ease-in
          angle = startAngle + (activeRomLimit - startAngle) * eased;
          mState = 'DOWN';
        }

        // Apply a high-end physiological micro-tremor jitter (±0.4°) for device realism
        const tremor = (Math.sin(elapsed * 22) + Math.cos(elapsed * 15)) * 0.3;
        const finalAngle = Math.max(0, parseFloat((angle + tremor).toFixed(1)));

        // Live battery drain simulation
        const currentBattery = Math.max(0, 92 - Math.floor(elapsed / 120));

        // Intermittent posturing alert simulation (e.g. leaning in cycle 3)
        let simulatedPosturalSway = false;
        let s2Pitch = parseFloat((4 + Math.sin(elapsed) * 1.5).toFixed(1));
        
        if (alertOnPosturalSway && elapsed > 12 && elapsed < 20) {
          simulatedPosturalSway = true;
          s2Pitch = parseFloat((18 + Math.cos(elapsed * 2) * 3).toFixed(1)); // elevated torso lean
        }

        // Active Repetition Incrementor
        // Triggers once per cycle completion (crossing 100% threshold)
        let nextReps = sessionReps;
        if (phase < prevRepPhaseRef.current) {
          nextReps += 1;
          setSessionReps(nextReps);

          // Clinical Voice feedback at rep milestone
          if (coachingVoiceEnabled) {
            if (nextReps === selectedExercise.reps) {
              setVoiceCoachInstruction(`Target repetitions reached. Squeeze and slowly complete the final hold.`);
            } else {
              setVoiceCoachInstruction(`Repetition ${nextReps} complete. Maintain control on the way down.`);
            }
          }
        }
        prevRepPhaseRef.current = phase;

        // Dynamic min/max logging
        setSessionMaxAngle(prev => Math.max(prev, finalAngle));
        setSessionMinAngle(prev => Math.min(prev, finalAngle));

        // Postural validation
        setPosturalAlertActive(simulatedPosturalSway);
        if (simulatedPosturalSway && coachingVoiceEnabled) {
          setVoiceCoachInstruction('Clinician Warning: Torso compensation detected. Sit straight.');
        } else if (!simulatedPosturalSway && mState === 'HOLD' && coachingVoiceEnabled) {
          setVoiceCoachInstruction('Excellent peak elevation! Hold state locked.');
        } else if (!simulatedPosturalSway && mState === 'UP' && coachingVoiceEnabled && finalAngle < 40) {
          setVoiceCoachInstruction('Smooth ascent. Keep elbow extended.');
        }

        // Update real-time ESP32 packet
        setLiveData({
          deviceId: 'ESP-001',
          timestamp: new Date().toISOString(),
          battery: currentBattery,
          signal: Math.floor(95 + (Math.sin(elapsed) * 3)),
          sensor1: {
            pitch: finalAngle,
            roll: parseFloat((3 + Math.sin(elapsed * 2) * 1).toFixed(1)),
            yaw: parseFloat((10 + Math.cos(elapsed) * 2).toFixed(1)),
          },
          sensor2: {
            pitch: s2Pitch,
            roll: parseFloat((1.5 + Math.sin(elapsed * 3) * 0.5).toFixed(1)),
            yaw: parseFloat((5 + Math.cos(elapsed * 1.5) * 1).toFixed(1)),
          },
          jointAngle: finalAngle,
          rom: Math.round(sessionMaxAngle),
          movement: mState,
          exercise: selectedExercise.name,
        });

      }, 200);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (tickRef.current) clearInterval(tickRef.current);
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
        devices,
        setDevices,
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
        liveData,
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
