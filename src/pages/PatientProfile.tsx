/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Patient, PhysicalExercise } from '../types';
import { useApp } from '../contexts/AppContext';
import {
  ArrowLeft,
  Calendar,
  Activity,
  Heart,
  TrendingUp,
  FileText,
  Play,
  Shield,
  Clock,
  User,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

interface PatientProfileProps {
  patient: Patient;
  onBack: () => void;
}

export const PatientProfile: React.FC<PatientProfileProps> = ({ patient, onBack }) => {
  const { setCurrentRoute, setSelectedExercise, startSession, exerciseLibrary, setPatients } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'sessions' | 'exercises' | 'history'>('overview');
  const [assignedExercises, setAssignedExercises] = useState(patient.assignedExercises || []);
  const [showAddExercise, setShowAddExercise] = useState(false);

  // Recharts dual mapping: ROM progress and Pain reduction
  const dualChartData = patient.romHistory.map((pt, index) => {
    return {
      date: pt.date,
      Achieved: pt.angle,
      Target: pt.targetAngle,
      Pain: patient.painHistory[index]?.score || 0,
    };
  });

  const handleLaunchExercise = (exerciseId: string) => {
    const fullEx = exerciseLibrary.find((e) => e.id === exerciseId);
    if (fullEx) {
      setSelectedExercise(fullEx);
      startSession(fullEx.id);
      setCurrentRoute('live-session');
    }
  };

  const handleAddExercise = (exercise: PhysicalExercise) => {
    const isAlreadyAssigned = assignedExercises.some((e) => e.id === exercise.id);
    if (isAlreadyAssigned) {
      setShowAddExercise(false);
      return;
    }

    const newAssigned = {
      id: exercise.id,
      name: exercise.name,
      joint: exercise.joint,
      targetAngle: exercise.targetAngle,
      repsTarget: exercise.reps,
      instructions: exercise.instructions,
    };

    const updatedAssigned = [...assignedExercises, newAssigned];
    setAssignedExercises(updatedAssigned);

    // Update global patients database
    setPatients(prev =>
      prev.map(p =>
        p.id === patient.id
          ? { ...p, assignedExercises: updatedAssigned }
          : p
      )
    );
    setShowAddExercise(false);
  };

  return (
    <div className="space-y-6 animate-fade-in" id="patient-profile-root">
      {/* Upper Navigation Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-all bg-white border border-slate-200 p-2 px-3 rounded-lg shadow-sm"
          id="profile-back-button"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Patients list</span>
        </button>
        <span className="text-[10px] font-mono bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-bold border border-blue-100">
          Medical File: {patient.id}
        </span>
      </div>

      {/* Patient Vital Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-xl bg-blue-50 text-blue-600 font-bold text-2xl flex items-center justify-center border border-blue-100 uppercase shrink-0 shadow-inner">
            {patient.name.substring(0, 2)}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{patient.name}</h2>
              <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                patient.status === 'Completed' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-blue-50 text-blue-600 border border-blue-100'
              }`}>
                {patient.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {patient.age} years old • {patient.gender} • Primary Doctor: {patient.doctor}
            </p>
            <p className="text-xs font-medium text-slate-400 mt-0.5">
              Diagnosis: <span className="text-slate-600 font-semibold">{patient.diagnosis}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-6 shrink-0 bg-slate-50 border border-slate-200 p-4 rounded-xl">
          <div className="text-center">
            <span className="text-[10px] text-slate-400 font-medium uppercase block">Progress</span>
            <span className="text-lg font-extrabold text-blue-600 font-mono mt-0.5 block">{patient.progress}%</span>
          </div>
          <span className="h-8 w-[1px] bg-slate-200"></span>
          <div className="text-center">
            <span className="text-[10px] text-slate-400 font-medium uppercase block">Joint Focus</span>
            <span className="text-xs font-bold text-slate-700 mt-1 block truncate max-w-[120px]">
              {patient.affectedJoint}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex space-x-1 bg-slate-100 p-1 rounded-xl w-full sm:w-max" id="profile-tabs-nav">
        {(['overview', 'sessions', 'exercises', 'history'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`text-xs font-semibold px-5 py-2 rounded-lg capitalize transition-all ${
              activeTab === tab
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Dynamic Tab Views */}
      <div className="grid grid-cols-1 gap-6" id="profile-tab-content">
        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            {/* Left Dual-Metric progress chart */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 flex flex-col h-[360px]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">Range of Motion (ROM) vs Pain Score</h3>
                  <p className="text-[10px] text-slate-400">Rehabilitation progress and pain reduction correlation over sessions</p>
                </div>
                <div className="flex items-center space-x-4 text-[10px] font-semibold text-slate-500 font-mono">
                  <span className="flex items-center"><span className="h-2.5 w-2.5 rounded-full bg-blue-600 mr-1.5"></span>Angle Achieved</span>
                  <span className="flex items-center"><span className="h-2.5 w-2.5 rounded-full bg-rose-500 mr-1.5"></span>Pain Index (0-10)</span>
                </div>
              </div>

              <div className="flex-1 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dualChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="date" stroke="#94A3B8" tickLine={false} />
                    <YAxis yAxisId="left" stroke="#2563EB" tickLine={false} domain={[0, 180]} label={{ value: 'Degrees (°)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#2563EB', fontWeight: 'bold' } }} />
                    <YAxis yAxisId="right" orientation="right" stroke="#DC2626" tickLine={false} domain={[0, 10]} label={{ value: 'Pain Scale (0-10)', angle: 90, position: 'insideRight', style: { textAnchor: 'middle', fill: '#DC2626', fontWeight: 'bold' } }} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '12px' }} />
                    <Line yAxisId="left" type="monotone" dataKey="Achieved" stroke="#2563EB" strokeWidth={3} activeDot={{ r: 6 }} />
                    <Line yAxisId="left" type="monotone" dataKey="Target" stroke="#CBD5E1" strokeWidth={1.5} strokeDasharray="5 5" dot={false} />
                    <Line yAxisId="right" type="monotone" dataKey="Pain" stroke="#DC2626" strokeWidth={3} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Right: Functional Clinical Summary */}
            <div className="space-y-6">
              {/* Pain & ROM Target Capsule */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight pb-3 border-b border-slate-100 mb-4">
                  Diagnostic Snapshot
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold block">Max Achieved ROM</span>
                      <span className="text-lg font-bold text-slate-800 font-mono">
                        {patient.romHistory[patient.romHistory.length - 1]?.angle || 0}°
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">Target: {patient.assignedExercises[0]?.targetAngle || 0}°</span>
                  </div>

                  <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold block">Active Pain Scale</span>
                      <span className="text-lg font-bold text-rose-500 font-mono">
                        {patient.painHistory[patient.painHistory.length - 1]?.score || 0} / 10
                      </span>
                    </div>
                    <span className="text-xs text-rose-400 font-semibold">Clinically Degraded</span>
                  </div>
                </div>
              </div>

              {/* Active Assigned Protocols */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">Active Protocols</h3>
                  <button
                    onClick={() => setActiveTab('exercises')}
                    className="text-[10px] font-bold text-blue-600 hover:text-blue-700"
                  >
                    Manage
                  </button>
                </div>
                <div className="space-y-3">
                  {assignedExercises.map((e) => (
                    <div key={e.id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                      <div>
                        <p className="text-xs font-bold text-slate-700">{e.name}</p>
                        <p className="text-[10px] text-slate-400">{e.repsTarget} reps • Target {e.targetAngle}°</p>
                      </div>
                      <button
                        onClick={() => handleLaunchExercise(e.id)}
                        className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm shadow-blue-500/20 transition-all"
                      >
                        <Play className="w-3.5 h-3.5" fill="white" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Sessions Log */}
        {activeTab === 'sessions' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 animate-fade-in">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">Session History</h3>
              <p className="text-[10px] text-slate-400">Archived medical data points containing full joint motion quality scores</p>
            </div>

            <div className="space-y-4">
              {patient.sessions.map((session) => (
                <div
                  key={session.id}
                  className="p-4 border border-slate-200 hover:border-slate-300 rounded-xl bg-slate-50/20 shadow-sm space-y-3 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-2">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span className="text-xs font-bold text-slate-700">{session.date}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs font-semibold text-slate-500">{session.exerciseName}</span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 font-mono">
                        Quality Score: {session.qualityScore}%
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">ID: {session.id}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium">
                    <div className="bg-white p-2 border border-slate-200 rounded-lg text-center shadow-sm">
                      <span className="text-[9px] text-slate-400 block font-semibold uppercase">Reps Done</span>
                      <span className="font-bold text-slate-700 font-mono text-sm mt-0.5 block">
                        {session.repsCompleted} / {session.repsTarget}
                      </span>
                    </div>

                    <div className="bg-white p-2 border border-slate-200 rounded-lg text-center shadow-sm">
                      <span className="text-[9px] text-slate-400 block font-semibold uppercase">Max Angle</span>
                      <span className="font-bold text-blue-600 font-mono text-sm mt-0.5 block">{session.maxAngle}°</span>
                    </div>

                    <div className="bg-white p-2 border border-slate-200 rounded-lg text-center shadow-sm">
                      <span className="text-[9px] text-slate-400 block font-semibold uppercase">Duration</span>
                      <span className="font-bold text-slate-700 font-mono text-sm mt-0.5 block">
                        {Math.floor(session.duration / 60)}m {session.duration % 60}s
                      </span>
                    </div>

                    <div className="bg-white p-2 border border-slate-200 rounded-lg text-center shadow-sm">
                      <span className="text-[9px] text-slate-400 block font-semibold uppercase">Pain Level</span>
                      <span className="font-bold text-rose-500 font-mono text-sm mt-0.5 block">{session.painLevel} / 10</span>
                    </div>
                  </div>

                  {session.clinicianNotes && (
                    <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 leading-relaxed border border-slate-200">
                      <span className="font-bold text-slate-700">Clinical Observations: </span>
                      {session.clinicianNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Exercises Configuration */}
        {activeTab === 'exercises' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">Active Prescribed Exercises</h3>
                <p className="text-[10px] text-slate-400">Exercises configured with specific limits and safety margins for home and clinic</p>
              </div>
              <button
                onClick={() => setShowAddExercise(!showAddExercise)}
                className="flex items-center space-x-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 py-2 px-3 rounded-lg shadow-md shadow-blue-500/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Prescribe Exercise</span>
              </button>
            </div>

            {showAddExercise && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-md space-y-4 animate-fade-in">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Clinical Exercise Catalogue</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {exerciseLibrary.map((ex) => (
                    <div key={ex.id} className="p-3 border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 transition-all flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded-full font-bold">{ex.category}</span>
                        <h5 className="text-xs font-bold text-slate-700 mt-2">{ex.name}</h5>
                        <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{ex.description}</p>
                      </div>
                      <button
                        onClick={() => handleAddExercise(ex)}
                        className="text-[10px] font-bold text-blue-600 mt-3 self-end hover:text-blue-700"
                      >
                        Add to patient
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {assignedExercises.map((e) => (
                <div key={e.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        <Activity className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-400">Target Angle: {e.targetAngle}°</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{e.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Focus Joint: {e.joint}</p>
                    </div>
                    <ul className="space-y-1.5 text-[11px] text-slate-500 list-disc pl-4 leading-relaxed">
                      {e.instructions.slice(0, 3).map((inst, index) => (
                        <li key={index}>{inst}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => handleLaunchExercise(e.id)}
                    className="w-full flex items-center justify-center space-x-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 py-2.5 rounded-lg shadow-md shadow-blue-500/10 transition-all"
                  >
                    <Play className="w-3.5 h-3.5" fill="white" />
                    <span>Begin Active Sensing</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: History Milestones */}
        {activeTab === 'history' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 animate-fade-in">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">Timeline & Clinical Milestones</h3>
              <p className="text-[10px] text-slate-400">Historical therapeutic benchmarks achieved since orthopedic admission</p>
            </div>

            <div className="relative border-l-2 border-slate-200 pl-6 ml-4 space-y-8">
              {/* Point 1 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-0.5 bg-emerald-500 border-4 border-white h-4.5 w-4.5 rounded-full" />
                <div>
                  <span className="text-[10px] font-mono text-blue-600 font-bold">2026-07-02</span>
                  <h4 className="text-xs font-bold text-slate-700 mt-1">Clinical Range Milestone: 138° Achieved</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Patient achieved active shoulder elevation of 138° with zero compensation. Symmetrical scapulohumeral rhythm noted during end hold.
                  </p>
                </div>
              </div>

              {/* Point 2 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-0.5 bg-blue-500 border-4 border-white h-4.5 w-4.5 rounded-full" />
                <div>
                  <span className="text-[10px] font-mono text-blue-600 font-bold">2026-06-10</span>
                  <h4 className="text-xs font-bold text-slate-700 mt-1">Active Rehabilitation Prescribed</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Transitioned from passive clinical stretches to active sensor-guided physical therapy. Shoulder flexion target initialized to 150°.
                  </p>
                </div>
              </div>

              {/* Point 3 */}
              <div className="relative">
                <div className="absolute -left-[31px] top-0.5 bg-amber-500 border-4 border-white h-4.5 w-4.5 rounded-full" />
                <div>
                  <span className="text-[10px] font-mono text-blue-600 font-bold">2026-05-12</span>
                  <h4 className="text-xs font-bold text-slate-700 mt-1">Orthopedic Intake & Assessment</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Admitted with primary right shoulder impingement and secondary rotator cuff tendinitis. Initial passive range of motion limited to 85° with painful arc trigger.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
