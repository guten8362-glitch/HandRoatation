/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PageRoute =
  | 'dashboard'
  | 'patients'
  | 'assessment'
  | 'live-session'
  | 'exercise-library'
  | 'reports'
  | 'devices'
  | 'analytics'
  | 'settings';

export interface ESP32Sensor {
  pitch: number;
  roll: number;
  yaw: number;
}

export interface ESP32Data {
  deviceId: string;
  timestamp: string;
  battery: number;
  signal: number;
  sensor1: ESP32Sensor;
  sensor2: ESP32Sensor;
  jointAngle: number;
  rom: number;
  movement: 'UP' | 'DOWN' | 'STATIONARY' | 'HOLD';
  exercise: string;
}

export interface JointMeasurement {
  date: string;
  angle: number;
  targetAngle: number;
  painLevel: number; // 0-10 scale
}

export interface ExerciseSession {
  id: string;
  date: string;
  exerciseName: string;
  duration: number; // in seconds
  repsCompleted: number;
  repsTarget: number;
  maxAngle: number;
  minAngle: number;
  rom: number;
  qualityScore: number; // 0-100 percentage
  painLevel: number;
  clinicianNotes: string;
}

export interface PatientExercise {
  id: string;
  name: string;
  joint: string;
  targetAngle: number;
  repsTarget: number;
  instructions: string[];
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  doctor: string;
  affectedJoint: string;
  lastVisit: string;
  progress: number; // 0 to 100 percentage
  status: 'Active' | 'Completed' | 'Pending';
  avatar?: string;
  diagnosis: string;
  onsetDate: string;
  romHistory: JointMeasurement[];
  sessions: ExerciseSession[];
  assignedExercises: PatientExercise[];
  painHistory: { date: string; score: number }[];
}

export interface MedicalNotification {
  id: string;
  time: string;
  type: 'info' | 'warning' | 'success' | 'alert';
  message: string;
  read: boolean;
  patientId?: string;
}

export interface PhysicalExercise {
  id: string;
  name: string;
  joint: string;
  description: string;
  targetAngle: number;
  reps: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  instructions: string[];
  precautions: string[];
  category: 'Shoulder' | 'Elbow' | 'Neck' | 'Hip' | 'Knee' | 'Ankle' | 'Wrist';
}

export interface DeviceConfig {
  id: string;
  name: string;
  macAddress: string;
  battery: number;
  signal: number;
  status: 'Connected' | 'Disconnected' | 'Calibrating';
  sensorHealth: 'Healthy' | 'Degraded' | 'Faulty';
  firmwareVersion: string;
  lastSync: string;
  calibrationOffset: number;
}
