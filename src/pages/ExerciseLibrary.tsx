/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { PhysicalExercise } from '../types';
import {
  Search,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Play,
  Activity,
  Sliders,
} from 'lucide-react';

export const ExerciseLibrary: React.FC = () => {
  const { exerciseLibrary, setSelectedExercise, startSession, setCurrentRoute } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Shoulder' | 'Elbow' | 'Knee' | 'Hip' | 'Wrist'>('All');
  const [selectedExDetail, setSelectedExDetail] = useState<PhysicalExercise | null>(null);

  // Filter Exercises Catalog
  const filteredExercises = exerciseLibrary.filter((ex) => {
    const matchesSearch =
      ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.joint.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = categoryFilter === 'All' || ex.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const handleLaunchExercise = (exercise: PhysicalExercise) => {
    setSelectedExercise(exercise);
    startSession(exercise.id);
    setCurrentRoute('live-session');
  };

  return (
    <div className="space-y-6 animate-fade-in" id="exercise-library-root">
      {/* Page Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-5 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Therapeutic Exercise Library</h2>
          <p className="text-xs text-slate-500 mt-1">
            Browse structured clinical protocols, configure movement targets, and review anatomical safety parameters.
          </p>
        </div>
        <div className="flex items-center space-x-1 bg-blue-50 text-blue-600 font-bold px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider border border-blue-100">
          <BookOpen className="w-4 h-4" />
          <span>Clinical Protocols ({exerciseLibrary.length})</span>
        </div>
      </div>

      {/* Advanced Filtering Dock */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search protocols, instructions, or focus joint..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        {/* Categories Scroller */}
        <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {(['All', 'Shoulder', 'Elbow', 'Knee', 'Hip', 'Wrist'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`text-[10px] font-bold px-4 py-2 rounded-lg border transition-all shrink-0 ${
                categoryFilter === cat
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/10'
                  : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Split Grid (Details drawer on selection) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Exercises Cards */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${selectedExDetail ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          {filteredExercises.map((ex) => (
            <div
              key={ex.id}
              onClick={() => setSelectedExDetail(ex)}
              className={`bg-white border p-6 rounded-2xl shadow-sm hover:shadow-md hover:border-slate-200/80 transition-all flex flex-col justify-between space-y-4 cursor-pointer relative ${
                selectedExDetail?.id === ex.id ? 'border-blue-500 ring-2 ring-blue-500/10' : 'border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-100/50 px-2.5 py-0.5 rounded-full font-mono">
                    {ex.category} Focus
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    ex.difficulty === 'Beginner' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                    {ex.difficulty}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-slate-900 leading-tight">{ex.name}</h4>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">Target: {ex.targetAngle}° • {ex.reps} repetitions</p>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{ex.description}</p>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedExDetail(ex);
                  }}
                  className="text-[10px] font-bold text-slate-500 hover:text-slate-800 flex items-center space-x-1"
                >
                  <span>Read protocol</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLaunchExercise(ex);
                  }}
                  className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg transition-all"
                  title="Launch with IoT Sensing"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right Side: Detailed Protocol View Panel */}
        {selectedExDetail && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-lg lg:col-span-5 space-y-6 self-start animate-fade-in" id="protocol-detail-sidebar">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div>
                <span className="text-[9px] font-bold bg-blue-50 text-blue-600 px-2.5 py-0.5 rounded-full font-mono border border-blue-100/50">
                  {selectedExDetail.category} Protocol
                </span>
                <h3 className="text-base font-extrabold text-slate-900 mt-2">{selectedExDetail.name}</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Focus Joint: {selectedExDetail.joint}</p>
              </div>
              <button
                onClick={() => setSelectedExDetail(null)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 bg-slate-50 p-1 px-2.5 rounded-md border border-slate-200/50"
              >
                Close
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Clinical Overview</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{selectedExDetail.description}</p>
              </div>

              {/* Set target statistics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-center">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">Peak Angle Goal</span>
                  <span className="text-sm font-bold text-blue-600 font-mono mt-0.5 block">{selectedExDetail.targetAngle}°</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-center">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">Repetition Target</span>
                  <span className="text-sm font-bold text-slate-700 font-mono mt-0.5 block">{selectedExDetail.reps} sets</span>
                </div>
              </div>

              {/* Steps Instructions */}
              <div className="space-y-2">
                <h4 className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                  <span>Physical Execution Steps</span>
                </h4>
                <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed font-medium">
                  {selectedExDetail.instructions.map((inst, index) => (
                    <li key={index}>{inst}</li>
                  ))}
                </ol>
              </div>

              {/* Precautions Box */}
              {selectedExDetail.precautions && selectedExDetail.precautions.length > 0 && (
                <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl space-y-1">
                  <h4 className="text-[10px] text-rose-700 font-bold uppercase tracking-wider flex items-center space-x-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Safety Precautions</span>
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-rose-600 leading-relaxed font-medium">
                    {selectedExDetail.precautions.map((prec, index) => (
                      <li key={index}>{prec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action trigger */}
              <button
                onClick={() => handleLaunchExercise(selectedExDetail)}
                className="w-full flex items-center justify-center space-x-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 py-3 rounded-lg shadow-md shadow-blue-500/10 transition-all cursor-pointer"
              >
                <Activity className="w-4 h-4" />
                <span>BIND AND START TELEMETRY</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
