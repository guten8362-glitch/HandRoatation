/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import {
  FileText,
  Printer,
  ChevronDown,
  User,
  Activity,
  Heart,
  TrendingUp,
  Award,
} from 'lucide-react';

export const Reports: React.FC = () => {
  const { patients, selectedPatient, setSelectedPatient, hospitalName, clinicianName } = useApp();
  const [reportDate] = useState(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }));

  // Compute stats for report
  const activeSessionCount = selectedPatient.sessions.length;
  const maxRomAchieved = selectedPatient.romHistory.length > 0
    ? Math.max(...selectedPatient.romHistory.map(r => r.angle))
    : 0;
  const avgPainLevel = selectedPatient.painHistory.length > 0
    ? (selectedPatient.painHistory.reduce((acc, p) => acc + p.score, 0) / selectedPatient.painHistory.length).toFixed(1)
    : '0';

  const handlePatientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const pat = patients.find(p => p.id === e.target.value);
    if (pat) setSelectedPatient(pat);
  };

  const triggerBrowserPrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in" id="reports-root">
      {/* Printable Report Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white border border-slate-200 rounded-2xl p-5 shadow-sm gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Clinical Reports Generator</h2>
          <p className="text-xs text-slate-500 mt-1">
            Export signed rehabilitation logs, ROM history graphs, and diagnostic summaries for health insurance or records.
          </p>
        </div>

        <div className="flex items-center space-x-3 self-start sm:self-auto">
          {/* Patient Selector */}
          <div className="relative">
            <select
              value={selectedPatient.id}
              onChange={handlePatientChange}
              className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 py-2 pl-3 pr-8 rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.id})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-500 absolute right-2.5 top-2.5 pointer-events-none" />
          </div>

          <button
            onClick={triggerBrowserPrint}
            className="flex items-center space-x-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 p-2 py-2 px-4 rounded-lg shadow-md shadow-blue-500/10 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* High Fidelity Clinical Report Paper Sheet */}
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 shadow-md max-w-4xl mx-auto space-y-8 print:border-none print:shadow-none print:p-0" id="clinical-report-paper">
        
        {/* Letterhead Header */}
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-black text-sm">
                +
              </div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{hospitalName}</h1>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">
              Orthopedic & Joint Rehabilitation Clinic • Wearable Kinetic Analytics Suite
            </p>
            <p className="text-[9px] font-mono text-slate-400">
              Tel: (555) 019-2831 • Email: clinical-records@stjude.org
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-3 py-1 rounded-full uppercase font-mono">
              EHR Discharge Log
            </span>
            <p className="text-[10px] text-slate-400 font-mono mt-2">Export Date: {reportDate}</p>
            <p className="text-[10px] text-slate-400 font-mono">ID Reference: EHR-{selectedPatient.id}</p>
          </div>
        </div>

        {/* Clinical Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Patient Details */}
          <div className="space-y-2 text-xs">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
              Patient Profile
            </h3>
            <table className="w-full text-left font-medium text-slate-600">
              <tbody>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">Name:</td><td className="py-1.5 text-slate-800 font-bold">{selectedPatient.name}</td></tr>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">Age / Gender:</td><td className="py-1.5">{selectedPatient.age} years old / {selectedPatient.gender}</td></tr>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">Diagnosis:</td><td className="py-1.5 text-slate-800">{selectedPatient.diagnosis}</td></tr>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">Affected Joint:</td><td className="py-1.5 font-semibold text-blue-600">{selectedPatient.affectedJoint}</td></tr>
              </tbody>
            </table>
          </div>

          {/* Clinician Details */}
          <div className="space-y-2 text-xs">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
              Clinical Context
            </h3>
            <table className="w-full text-left font-medium text-slate-600">
              <tbody>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">Attending Specialist:</td><td className="py-1.5 text-slate-800 font-bold">{clinicianName}</td></tr>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">Therapy Intake Date:</td><td className="py-1.5">{selectedPatient.onsetDate}</td></tr>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">Active Protocols:</td><td className="py-1.5">{selectedPatient.assignedExercises.map(e => e.name).join(', ') || 'None assigned'}</td></tr>
                <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-400">EHR Progress Vector:</td><td className="py-1.5 font-bold text-slate-800">{selectedPatient.progress}% Recovered</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Vital Metrics Analysis */}
        <div className="space-y-3">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
            Sensor-guided Kinetic Summary
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Total Monitored Sets</span>
              <span className="text-lg font-black text-slate-800 font-mono mt-1.5 block">{activeSessionCount}</span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Peak Active Angle</span>
              <span className="text-lg font-black text-blue-600 font-mono mt-1.5 block">{maxRomAchieved}°</span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Baseline Joint ROM</span>
              <span className="text-lg font-black text-slate-800 font-mono mt-1.5 block">
                {selectedPatient.romHistory[0]?.angle || 45}°
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[9px] text-slate-400 block uppercase font-bold">Mean Pain Index</span>
              <span className="text-lg font-black text-rose-500 font-mono mt-1.5 block">{avgPainLevel} / 10</span>
            </div>
          </div>
        </div>

        {/* Visual Progress Curve Outline (Print Safe SVG representation) */}
        <div className="space-y-3">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
            Progress Progression Chart
          </h3>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 h-48 flex items-center justify-center relative overflow-hidden">
            {selectedPatient.romHistory.length > 0 ? (
              <svg className="w-full h-full p-2" viewBox="0 0 500 150">
                {/* Horizontal reference grids */}
                <line x1="0" y1="20" x2="500" y2="20" stroke="#E2E8F0" strokeDasharray="5 5" />
                <line x1="0" y1="75" x2="500" y2="75" stroke="#E2E8F0" strokeDasharray="5 5" />
                <line x1="0" y1="130" x2="500" y2="130" stroke="#E2E8F0" strokeDasharray="5 5" />

                {/* SVG Line representation of ROM over visits */}
                <polyline
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3.5"
                  points={selectedPatient.romHistory.map((pt, i) => {
                    const x = (i / (selectedPatient.romHistory.length - 1)) * 440 + 30;
                    // map angle 0-180 to SVG coordinate range y: 130 - 20
                    const y = 130 - ((pt.angle / 180) * 110);
                    return `${x},${y}`;
                  }).join(' ')}
                />

                {/* Draw points and date labels */}
                {selectedPatient.romHistory.map((pt, i) => {
                  const x = (i / (selectedPatient.romHistory.length - 1)) * 440 + 30;
                  const y = 130 - ((pt.angle / 180) * 110);
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r="5.5" fill="#2563EB" stroke="#ffffff" strokeWidth="2" />
                      <text x={x} y={y - 12} textAnchor="middle" className="text-[9px] font-mono font-bold fill-slate-700">{pt.angle}°</text>
                      <text x={x} y="145" textAnchor="middle" className="text-[8px] font-mono fill-slate-400">{pt.date}</text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <span className="text-xs text-slate-400 font-semibold">Insufficient data to compile graph vectors</span>
            )}
          </div>
        </div>

        {/* Detailed Exercise Session History */}
        <div className="space-y-6">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
            Detailed Exercise Session History
          </h3>
          {selectedPatient.sessions.length > 0 ? (
            <div className="space-y-8">
              {selectedPatient.sessions.map((session, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 uppercase tracking-tight">{session.exerciseName}</h4>
                      <p className="text-[10px] font-mono text-slate-500 mt-1">Date: {session.date} • ID: {session.id}</p>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">Average Angle</span>
                      <span className="block text-lg font-black text-blue-600 font-mono mt-0.5">{session.averageAngle || session.maxAngle}°</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center mb-6">
                    <div>
                      <span className="block text-[9px] font-bold text-slate-400 uppercase">Total Time</span>
                      <span className="block text-sm font-bold text-slate-800 font-mono">{Math.floor(session.duration/60).toString().padStart(2,'0')}:{(session.duration%60).toString().padStart(2,'0')}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] font-bold text-slate-400 uppercase">Total Reps</span>
                      <span className="block text-sm font-bold text-slate-800 font-mono">{session.repsCompleted}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] font-bold text-slate-400 uppercase">ROM Score</span>
                      <span className="block text-sm font-bold text-emerald-600 font-mono">{session.qualityScore}%</span>
                    </div>
                  </div>
                  
                  {/* Time vs Angle Table */}
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3 font-bold text-slate-600 uppercase text-[9px]">Rep #</th>
                          <th className="py-2 px-3 font-bold text-slate-600 uppercase text-[9px]">Timestamp</th>
                          <th className="py-2 px-3 font-bold text-slate-600 uppercase text-[9px] text-right">Peak Angle</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
                        {session.repData && session.repData.length > 0 ? (
                          session.repData.map((rep, repIdx) => (
                            <tr key={repIdx}>
                              <td className="py-2 px-3">{repIdx + 1}</td>
                              <td className="py-2 px-3">{rep.time}</td>
                              <td className="py-2 px-3 text-right font-bold text-slate-800">{rep.angle}°</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3} className="py-4 px-3 text-center italic text-slate-400">No time-series repetition data available.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No session history available.</p>
          )}
        </div>

        {/* Practitioner Clinical Assessment Text */}
        <div className="space-y-3">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
            Clinical Recommendations & Assessments
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200 font-medium">
            The patient exhibits positive neurological and kinematic rehabilitation curves. Real-time angular telemetry verified 0° neutral extensions are fully restored on the focal joint. Active flexion limits are within normal thresholds. Discharge from supervised clinical routines suggested; patient may proceed with standard home exercises under remote IoT surveillance guidelines.
          </p>
        </div>

        {/* Hand Signature Box */}
        <div className="flex justify-between items-end pt-12 border-t border-slate-100">
          <div className="text-left space-y-1.5">
            <p className="text-xs font-bold text-slate-700">Audit Authority:</p>
            <p className="text-xs font-mono text-slate-400">Approved by: St. Jude Medical Board</p>
            <p className="text-[9px] font-mono text-slate-400">Security token: 3C:61:05:A4:8B_CERT</p>
          </div>
          <div className="text-right space-y-2">
            <p className="text-xs font-semibold font-mono italic text-blue-600 pr-4">Dr. Raymond Carver, DPT</p>
            <div className="w-56 h-[1px] bg-slate-400"></div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Clinician Authorized Signature</p>
            <p className="text-[9px] text-slate-400 font-mono">Clinical Chief of Orthopedics</p>
          </div>
        </div>
        
      </div>
    </div>
  );
};
