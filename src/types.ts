/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PageRoute =
  | 'dashboard'
  | 'live-session'
  | 'reports'
  | 'devices'
  | 'analytics';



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
  averageAngle?: number;
  repData?: { time: string; angle: number }[];
  qualityScore: number; // 0-100 percentage
  painLevel: number;
  clinicianNotes: string;
  activeSide?: string;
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
  full_name: string;
  age: number;
  gender: string;
  height: number;
  weight: number;
  phone: string;
  email: string;
  mrn?: string;
  primary_diagnosis: string;
  affected_side: string;
  referring_doctor: string;
  assessment_date: string;
  notes?: string;
  sessions?: Session[];
}

export interface Assessment {
  id: string;
  exercise_name: string;
  duration: number;
  rom: number;
  max_angle: number;
  min_angle: number;
  avg_angle: number;
  quality_score: number;
  compensation_events: number;
  reps: number;
  speed: string;
  feedback_summary: string;
}

export interface Session {
  id: string;
  patient_id: string;
  date: string;
  doctor_notes?: string;
  recommendations?: string;
  next_review_date?: string;
  overall_score: number;
  assessments: Assessment[];
  interpretation?: string;
}

// Deprecated App Context Type (from earlier phases)
export interface PatientDeprecated {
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
