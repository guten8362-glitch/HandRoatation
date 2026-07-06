/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import {
  Play,
  Square,
  Pause,
  AlertTriangle,
  RotateCcw,
  Volume2,
  Cpu,
  Wifi,
  Battery,
  ShieldAlert,
  ChevronDown,
} from 'lucide-react';

export const LiveSession: React.FC = () => {
  const {
    selectedPatient,
    exerciseLibrary,
    selectedExercise,
    setSelectedExercise,
    isSessionRunning,
    isSessionPaused,
    startSession,
    stopSession,
    pauseSession,
    liveData,
    sessionReps,
    sessionMaxAngle,
    sessionMinAngle,
    sessionDuration,
    sessionQuality,
    voiceCoachInstruction,
    posturalAlertActive,
    calibrateSensors,
    isCalibrating,
  } = useApp();

  const [showJsonDump, setShowJsonDump] = useState(false);

  // Helper to format session duration
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Determine current category and joint angle mapping
  const currentAngle = liveData.jointAngle;
  const targetAngle = selectedExercise.targetAngle;
  const progressPercent = Math.min(100, Math.round((currentAngle / targetAngle) * 100));

  return (
    <div className="space-y-6 animate-fade-in" id="live-session-root">
      {/* Session Title & Active Patient Summary */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-5 shadow-sm gap-4">
        <div className="flex items-center space-x-4">
          <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center font-bold text-sm">
            {selectedPatient.name.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
              Active Rehabilitation Session
            </span>
            <h2 className="text-base font-bold text-slate-900 leading-tight mt-0.5">
              {selectedPatient.name} • <span className="text-blue-600">{selectedExercise.name}</span>
            </h2>
          </div>
        </div>

        {/* Quick Protocol Switcher */}
        <div className="flex items-center space-x-3 self-start md:self-auto">
          <span className="text-xs font-semibold text-slate-400 hidden sm:inline">Active Protocol:</span>
          <div className="relative">
            <select
              disabled={isSessionRunning}
              value={selectedExercise.id}
              onChange={(e) => {
                const ex = exerciseLibrary.find((ex) => ex.id === e.target.value);
                if (ex) setSelectedExercise(ex);
              }}
              className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 py-1.5 pl-3 pr-8 rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {exerciseLibrary.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-500 absolute right-2.5 top-2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Main Real-Time Core Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Col: Anatomical Skeletal Simulation Model */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-7 flex flex-col items-center justify-center relative min-h-[460px]">
          <span className="absolute top-4 left-4 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
            Anatomical Vector Model (Joint Simulation)
          </span>

          {/* Active Postural Leaning Warning Block */}
          {posturalAlertActive && (
            <div className="absolute top-12 left-4 right-4 bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-center space-x-3 text-rose-600 animate-pulse z-20">
              <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
              <div className="text-[11px] leading-tight">
                <p className="font-bold">Postural Torso Sway Alert</p>
                <p className="font-medium text-rose-500/80">
                  Upper torso sensor ESP-002 pitch ({liveData.sensor2.pitch}°) exceeds compensation limit (15°).
                </p>
              </div>
            </div>
          )}

          {/* Dynamic SVG Anatomical Joint Representation */}
          <div className="w-full flex items-center justify-center py-8">
            <svg viewBox="0 0 400 400" className="w-72 h-72">
              {/* Ground Anchor */}
              <line x1="50" y1="360" x2="350" y2="360" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />

              {/* Anatomical Torso Outline */}
              <path
                d="M 180 150 C 180 100, 220 100, 220 150 L 220 280 C 220 300, 180 300, 180 280 Z"
                fill="#F8FAFC"
                stroke="#E2E8F0"
                strokeWidth="3"
              />

              {/* Patient Joint Node Center (Right Shoulder / Joint Joint Anchor) */}
              <circle cx="180" cy="150" r="14" fill="#DBEAFE" stroke="#2563EB" strokeWidth="4" />
              <text x="180" y="154" textAnchor="middle" className="text-[10px] font-bold text-blue-700 fill-current">J1</text>

              {/* Rotating Arm Path (Shoulder Flexion / Joint Vector) */}
              <g
                style={{
                  transform: `rotate(${currentAngle}deg)`,
                  transformOrigin: '180px 150px',
                  transition: 'transform 100ms linear',
                }}
              >
                {/* Arm bone line */}
                <line x1="180" y1="150" x2="180" y2="280" stroke="#2563EB" strokeWidth="8" strokeLinecap="round" />
                
                {/* Upper arm segment indicator */}
                <line x1="180" y1="150" x2="180" y2="280" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />

                {/* Hand/Tip Joint */}
                <circle cx="180" cy="280" r="10" fill="#2563EB" stroke="#ffffff" strokeWidth="3" />
                <text x="180" y="320" textAnchor="middle" className="text-[9px] font-mono font-bold text-slate-400 fill-current">
                  Arm Vector
                </text>
              </g>

              {/* Real-time Angle Arc Display */}
              <path
                d={`M 180 190 A 40 40 0 ${currentAngle > 180 ? 1 : 0} 1 ${
                  180 + 40 * Math.sin((currentAngle * Math.PI) / 180)
                } ${150 + 40 * Math.cos((currentAngle * Math.PI) / 180)}`}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="4"
                strokeDasharray="4 2"
              />

              {/* Anatomical Head representation */}
              <circle cx="200" cy="90" r="22" fill="#F1F5F9" stroke="#E2E8F0" strokeWidth="3" />
            </svg>
          </div>

          {/* Current movement status label */}
          <div className="flex items-center space-x-3 bg-slate-50 border border-slate-200 p-2.5 px-5 rounded-xl">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
              Kinematics:
            </span>
            <span
              className={`text-xs font-extrabold px-3 py-0.5 rounded-full ${
                liveData.movement === 'UP'
                  ? 'bg-blue-50 text-blue-600 border border-blue-100 animate-pulse'
                  : liveData.movement === 'DOWN'
                  ? 'bg-sky-50 text-sky-600 border border-sky-100'
                  : liveData.movement === 'HOLD'
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {liveData.movement}
            </span>
          </div>
        </div>

        {/* Right Col: Telemetry metrics / dial gauges */}
        <div className="space-y-6 lg:col-span-5 flex flex-col justify-between">
          
          {/* Main Dial Block */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center relative overflow-hidden">
            <span className="absolute top-4 left-4 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
              Real-time Angle (Pitch)
            </span>

            {/* Micro-Telemetry icons */}
            <div className="absolute top-4 right-4 flex items-center space-x-1.5 text-xs text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-blue-500" />
              <span className="font-mono text-[10px] font-bold">ESP001</span>
            </div>

            {/* Visual Angle Number */}
            <div className="py-8">
              <h1 className="text-6xl font-extrabold text-slate-900 tracking-tighter font-mono flex items-center justify-center">
                {currentAngle}°
              </h1>
              <p className="text-[10px] text-slate-400 mt-1 uppercase font-semibold tracking-wider">
                Active Angle • Target {targetAngle}°
              </p>
            </div>

            {/* Custom Clinical Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-100 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                <span>0° Neutral</span>
                <span>{progressPercent}% of target achieved</span>
                <span>Max {targetAngle}°</span>
              </div>
            </div>
          </div>

          {/* Core Metrics: Reps / Duration / Quality */}
          <div className="grid grid-cols-3 gap-4">
            {/* Rep Counter */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center shadow-sm">
              <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">Repetitions</span>
              <span className="text-xl font-black text-slate-900 font-mono mt-1.5 block">
                {sessionReps} <span className="text-xs text-slate-400 font-normal">/ {selectedExercise.reps}</span>
              </span>
            </div>

            {/* Duration */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center shadow-sm">
              <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">Active Timer</span>
              <span className="text-xl font-black text-slate-900 font-mono mt-1.5 block">
                {formatTime(sessionDuration)}
              </span>
            </div>

            {/* Joint Score */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center shadow-sm">
              <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">ROM Score</span>
              <span className="text-xl font-black text-emerald-600 font-mono mt-1.5 block">
                {sessionQuality}%
              </span>
            </div>
          </div>

          {/* Sound Coach Area with ambient animations */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 relative overflow-hidden">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Clinical Voice Coach Guidance
            </span>
            <div className="flex items-center space-x-3.5 bg-blue-50/50 border border-blue-100/50 p-3 rounded-xl">
              <div className="p-2.5 bg-blue-600 text-white rounded-lg relative">
                <Volume2 className="w-5 h-5" />
                {isSessionRunning && !isSessionPaused && (
                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-blue-500"></span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-700 leading-normal font-semibold flex-1">
                {voiceCoachInstruction}
              </p>
            </div>
          </div>

          {/* Clinical Session Controllers */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Start/Pause Control */}
              {!isSessionRunning ? (
                <button
                  onClick={() => startSession(selectedExercise.id)}
                  className="col-span-2 w-full flex items-center justify-center space-x-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 py-3 rounded-lg shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                  id="btn-session-start"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>START EXERCISE</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={pauseSession}
                    className="flex items-center justify-center space-x-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 py-3 rounded-lg transition-all cursor-pointer"
                    id="btn-session-pause"
                  >
                    {isSessionPaused ? <Play className="w-4 h-4 fill-slate-700" /> : <Pause className="w-4 h-4" />}
                    <span>{isSessionPaused ? 'RESUME' : 'PAUSE'}</span>
                  </button>
                  <button
                    onClick={() => stopSession(true)}
                    className="flex items-center justify-center space-x-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 py-3 rounded-lg shadow-md shadow-emerald-500/10 transition-all cursor-pointer"
                    id="btn-session-save"
                  >
                    <Square className="w-4 h-4 fill-white" />
                    <span>SAVE & END</span>
                  </button>
                </>
              )}
            </div>

            {/* Quick Calibration Action */}
            <div className="flex gap-4">
              <button
                disabled={isCalibrating || isSessionRunning}
                onClick={calibrateSensors}
                className="flex-1 flex items-center justify-center space-x-1 text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 py-2.5 rounded-lg border border-blue-100 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                id="btn-session-calibrate"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isCalibrating ? 'CALIBRATING...' : 'CALIBRATE SENSORS'}</span>
              </button>

              {/* EMERGENCY STOP (ABORT) */}
              {isSessionRunning && (
                <button
                  onClick={() => stopSession(false)}
                  className="flex-1 flex items-center justify-center space-x-1 text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 py-2.5 rounded-lg border border-rose-100 transition-all cursor-pointer"
                  id="btn-emergency-stop"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>EMERGENCY ABORT</span>
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* BLE/ESP32 Packet Telemetry (Future Readiness Verification) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm" id="packet-debugger-card">
        <button
          onClick={() => setShowJsonDump(!showJsonDump)}
          className="w-full flex items-center justify-between text-left focus:outline-none"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-slate-100 rounded-lg">
              <Cpu className="w-4 h-4 text-slate-500" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Sensing Hardware Packets</h3>
              <p className="text-[10px] text-slate-400">Stream packet JSON structure matching future ESP32 serial dumps</p>
            </div>
          </div>
          <span className="text-[10px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
            {showJsonDump ? 'Hide Stream' : 'View Raw Package'}
          </span>
        </button>

        {showJsonDump && (
          <div className="mt-4 p-4 bg-slate-950 text-slate-300 rounded-2xl border border-slate-800 font-mono text-[10px] leading-relaxed overflow-x-auto shadow-inner">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-900 text-slate-500">
              <span>ESP32_DATA_STREAM // Active Serial Listener</span>
              <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>200ms Refresh Rate</span>
            </div>
            <pre className="text-sky-400">{JSON.stringify(liveData, null, 4)}</pre>
          </div>
        )}
      </div>
    </div>
  );
};
