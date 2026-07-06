/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import {
  ClipboardCheck,
  CheckCircle2,
  Stethoscope,
  ChevronRight,
  TrendingDown,
  Info,
  ShieldCheck,
} from 'lucide-react';

export const Assessment: React.FC = () => {
  const { selectedPatient, setPatients } = useApp();
  const [activeJointType, setActiveJointType] = useState<'Shoulder' | 'Knee' | 'Elbow'>('Shoulder');
  
  // Assessment Inputs
  const [passiveAngle, setPassiveAngle] = useState(120);
  const [activeAngle, setActiveAngle] = useState(110);
  const [painScale, setPainScale] = useState(4);
  const [hasImpingement, setHasImpingement] = useState(true);
  const [hasTorsoCompensation, setHasTorsoCompensation] = useState(false);
  const [clinicalImpression, setClinicalImpression] = useState(
    'Mild painful arc observed between 90° and 110°. Significant improvement in passive ROM compared to intake. Recommended continuation of shoulder flexion protocol with close telemetry monitoring.'
  );

  const [assessmentSaved, setAssessmentSaved] = useState(false);

  // GALS (Gait, Arms, Legs, Spine) clinical markers
  const [galsMarkers, setGalsMarkers] = useState({
    gaitSymmetrical: true,
    fullElbowExtension: false,
    cervicalSpineRotationOk: true,
    kneeSymmetricalFlexion: true,
  });

  // Calculate clinical mobility classification
  const calculateMobilityIndex = () => {
    let maxRange = 180;
    if (activeJointType === 'Shoulder') maxRange = 150;
    if (activeJointType === 'Knee') maxRange = 120;
    if (activeJointType === 'Elbow') maxRange = 135;

    const ratio = activeAngle / maxRange;
    if (ratio >= 0.9) return { label: 'Normal / Restored', style: 'bg-emerald-50 text-emerald-600 border-emerald-100' };
    if (ratio >= 0.7) return { label: 'Mild Impairment', style: 'bg-blue-50 text-blue-600 border-blue-100' };
    if (ratio >= 0.4) return { label: 'Moderate Restriction', style: 'bg-amber-50 text-amber-600 border-amber-100' };
    return { label: 'Severe Restriction', style: 'bg-rose-50 text-rose-600 border-rose-100' };
  };

  const mobilityClass = calculateMobilityIndex();

  const handleSaveAssessment = () => {
    setAssessmentSaved(true);
    setTimeout(() => {
      setAssessmentSaved(false);
    }, 3000);

    // Save notes to active patient sessions
    setPatients(prev =>
      prev.map(p => {
        if (p.id === selectedPatient.id) {
          // Add a clinical session note
          return {
            ...p,
            romHistory: [
              ...p.romHistory,
              {
                date: 'Assm ' + new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
                angle: activeAngle,
                targetAngle: activeJointType === 'Shoulder' ? 150 : activeJointType === 'Knee' ? 120 : 135,
                painLevel: painScale,
              }
            ],
            painHistory: [
              ...p.painHistory,
              {
                date: 'Assm ' + new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
                score: painScale,
              }
            ],
          };
        }
        return p;
      })
    );
  };

  return (
    <div className="space-y-6 animate-fade-in" id="assessment-root">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-5 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Clinical Joint Assessment</h2>
          <p className="text-xs text-slate-500 mt-1">
            Perform physical measurements, log passive mobility arcs, and audit skeletal postural compensations.
          </p>
        </div>
        <div className="flex items-center space-x-1 bg-blue-50 text-blue-600 font-bold px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider border border-blue-100">
          <ClipboardCheck className="w-4 h-4" />
          <span>Intake Assessment Module</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Metric calculator forms */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">Mobility & ROM Diagnostics</h3>
            <div className="flex space-x-1 bg-slate-50 p-1 rounded-xl">
              {(['Shoulder', 'Knee', 'Elbow'] as const).map((jt) => (
                <button
                  key={jt}
                  onClick={() => setActiveJointType(jt)}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-lg capitalize transition-all ${
                    activeJointType === jt ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {jt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Input 1 */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold uppercase block">Passive ROM (Degrees)</label>
              <input
                type="number"
                value={passiveAngle}
                onChange={(e) => setPassiveAngle(parseInt(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <span className="text-[9px] text-slate-400 leading-normal block">Range achieved via passive therapist guidance.</span>
            </div>

            {/* Input 2 */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold uppercase block">Active ROM (Degrees)</label>
              <input
                type="number"
                value={activeAngle}
                onChange={(e) => setActiveAngle(parseInt(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <span className="text-[9px] text-slate-400 leading-normal block">Range achieved via patient active muscle contraction.</span>
            </div>

            {/* Input 3 */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold uppercase block">Pain Level (VAS Scale 0-10)</label>
              <input
                type="range"
                min="0"
                max="10"
                value={painScale}
                onChange={(e) => setPainScale(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer focus:outline-none"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-semibold font-mono">
                <span>0 (None)</span>
                <span className="text-rose-500 font-bold">{painScale} (Active pain)</span>
                <span>10 (Severe)</span>
              </div>
            </div>

            {/* Clinical switches */}
            <div className="space-y-4">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Biomechanical Anomalies</span>
              <div className="space-y-2">
                <label className="flex items-center space-x-2 text-xs text-slate-600 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasImpingement}
                    onChange={(e) => setHasImpingement(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                  />
                  <span>Painful impingement arc present</span>
                </label>
                <label className="flex items-center space-x-2 text-xs text-slate-600 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasTorsoCompensation}
                    onChange={(e) => setHasTorsoCompensation(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                  />
                  <span>Postural trunk compensation detected</span>
                </label>
              </div>
            </div>
          </div>

          {/* Clinical notes editor */}
          <div className="space-y-1.5 pt-4 border-t border-slate-100">
            <label className="text-[10px] text-slate-400 font-bold uppercase block">clinical impression & diagnostics</label>
            <textarea
              value={clinicalImpression}
              onChange={(e) => setClinicalImpression(e.target.value)}
              rows={4}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 leading-relaxed text-slate-700"
            />
          </div>

          {/* Save Action */}
          <div className="flex items-center space-x-4 pt-2">
            <button
              onClick={handleSaveAssessment}
              className="flex items-center space-x-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 p-2.5 px-6 rounded-lg shadow-md shadow-blue-500/15 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Log Assessment Report</span>
            </button>
            {assessmentSaved && (
              <span className="text-xs font-bold text-emerald-600 flex items-center space-x-1 animate-pulse">
                <CheckCircle2 className="w-4 h-4" />
                <span>Assessment Saved to Electronic Health Record (EHR)</span>
              </span>
            )}
          </div>
        </div>

        {/* Right Col: Orthopedic diagnosis indexes */}
        <div className="space-y-6">
          {/* Diagnostic classification capsule */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight pb-3 border-b border-slate-100 mb-4">
              Mobility Index Output
            </h3>
            <div className="space-y-4">
              <div className={`p-4 rounded-xl border text-center font-bold text-xs ${mobilityClass.style}`}>
                Mobility Class: {mobilityClass.label}
              </div>
              
              <div className="space-y-2 text-xs font-medium text-slate-500 leading-normal">
                <div className="flex items-start space-x-2">
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <p>
                    Mobility indices are calculated comparing active ROM ranges against baseline physiological norms.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* GALS Screening markers */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight pb-3 border-b border-slate-100 mb-4">
              GALS Structural Screening
            </h3>
            <div className="space-y-3">
              {Object.entries(galsMarkers).map(([key, value]) => (
                <button
                  key={key}
                  onClick={() =>
                    setGalsMarkers((prev) => ({ ...prev, [key]: !value }))
                  }
                  className="w-full flex items-center justify-between p-2 px-3 bg-slate-50 hover:bg-slate-100/60 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 transition-all text-left"
                >
                  <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                  <span className={`h-2.5 w-2.5 rounded-full ${value ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
