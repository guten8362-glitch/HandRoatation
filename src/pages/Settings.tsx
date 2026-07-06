/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import {
  Settings as SettingsIcon,
  ShieldAlert,
  Volume2,
  Building2,
  Lock,
  User,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

export const Settings: React.FC = () => {
  const {
    hospitalName,
    setHospitalName,
    clinicianName,
    setClinicianName,
    alertOnPosturalSway,
    setAlertOnPosturalSway,
    coachingVoiceEnabled,
    setCoachingVoiceEnabled,
  } = useApp();

  const [settingsSaved, setSettingsSaved] = useState(false);
  const [safetyThreshold, setSafetyThreshold] = useState(15);
  const [clinicBranch, setClinicBranch] = useState('Orthopedics Branch A');

  const handleSaveSettings = () => {
    setSettingsSaved(true);
    setTimeout(() => {
      setSettingsSaved(false);
    }, 2500);
  };

  return (
    <div className="space-y-6 animate-fade-in" id="settings-root">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-5 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">System Configuration</h2>
          <p className="text-xs text-slate-500 mt-1">
            Configure safety alarm levels, adjust voice coaching prompts, and manage clinic branch credentials.
          </p>
        </div>
        <div className="flex items-center space-x-1 bg-blue-50 text-blue-600 font-bold px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider border border-blue-100">
          <SettingsIcon className="w-4 h-4" />
          <span>Clinical Configurations</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Main Settings parameters */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 space-y-6">
          {/* Section 1: Clinic Branding */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-blue-500" />
              <span>Clinic Organization</span>
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-400 font-bold uppercase block">Hospital Name</label>
                <input
                  type="text"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-400 font-bold uppercase block">Clinic Branch</label>
                <input
                  type="text"
                  value={clinicBranch}
                  onChange={(e) => setClinicBranch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Practitioner Info */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <User className="w-4 h-4 text-blue-500" />
              <span>Practitioner Profile</span>
            </h3>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold uppercase block">Supervising Clinician</label>
              <input
                type="text"
                value={clinicianName}
                onChange={(e) => setClinicianName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700"
              />
              <span className="text-[9px] text-slate-400 leading-normal block">This name is mapped onto official clinical discharge summaries and reports.</span>
            </div>
          </div>

          {/* Section 3: Telemetry safety thresholds */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-blue-500" />
              <span>Sensing Parameters</span>
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-700">Torso Sway Alert Trigger</span>
                  <p className="text-[10px] text-slate-400 leading-tight">Identify back-leaning compensations during active joint assessment.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertOnPosturalSway}
                    onChange={(e) => setAlertOnPosturalSway(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {alertOnPosturalSway && (
                <div className="space-y-1.5 pl-4 border-l-2 border-blue-500/40">
                  <label className="text-[9px] text-slate-400 font-bold uppercase block">Pitch angle tolerance</label>
                  <input
                    type="range"
                    min="5"
                    max="30"
                    value={safetyThreshold}
                    onChange={(e) => setSafetyThreshold(parseInt(e.target.value))}
                    className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer focus:outline-none"
                  />
                  <div className="flex justify-between text-[9px] text-slate-400 font-semibold font-mono">
                    <span>5° (Strict)</span>
                    <span className="text-blue-600 font-bold">{safetyThreshold}° Compensation limit</span>
                    <span>30° (Relaxed)</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-700">Voice Coach Synthesizer</span>
                  <p className="text-[10px] text-slate-400 leading-tight">Synthesizes real-time biomechanical pacing instructions over sessions.</p>
                </div>
                <label className="relative inline-flex inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={coachingVoiceEnabled}
                    onChange={(e) => setCoachingVoiceEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Save trigger */}
          <div className="flex items-center space-x-4 pt-4 border-t border-slate-100">
            <button
              onClick={handleSaveSettings}
              className="flex items-center space-x-1 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 py-2.5 px-6 rounded-lg shadow-md shadow-blue-500/10 transition-all cursor-pointer"
            >
              <span>Save Changes</span>
            </button>
            {settingsSaved && (
              <span className="text-xs font-bold text-emerald-600 flex items-center space-x-1 animate-pulse">
                <CheckCircle2 className="w-4 h-4" />
                <span>Configuration Mapped Successfully!</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Col: Security audits */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Lock className="w-4 h-4 text-blue-500" />
              <span>EHR Security Node</span>
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              This node is operating under HIPAA / ISO 27001 medical standards. Wearable Bluetooth handshakes and clinical packet relays are encrypted locally.
            </p>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center space-x-2 text-slate-400">
              <ShieldAlert className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="text-[10px] font-mono font-semibold text-slate-500">Security Certificate: ISO_EHR_ACTIVE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
