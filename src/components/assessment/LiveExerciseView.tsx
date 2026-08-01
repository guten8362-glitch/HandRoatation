import React, { useEffect, useState } from 'react';
import { StepLayout } from './StepLayout';
import { useVision } from '../../contexts/VisionContext';
import { useApp } from '../../contexts/AppContext';
import { Square, AlertTriangle, Activity, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LiveExerciseViewProps {
  onComplete: () => void;
}

interface RepData {
  id: number;
  side?: string;
  direction?: string;
  maxFlexion: number;
  maxExtension: number;
  rom: number;
  quality: string;
}

export const LiveExerciseView: React.FC<LiveExerciseViewProps> = ({ onComplete }) => {
  const { payload, isConnected } = useVision();
  const { 
    sessionDuration,
    selectedExercise
  } = useApp();

  const [lastFeedback, setLastFeedback] = useState<string>('');
  const [repsHistory, setRepsHistory] = useState<RepData[]>([]);
  const [currentRepCount, setCurrentRepCount] = useState<number>(0);

  useEffect(() => {
    if (payload?.feedback && payload.feedback !== lastFeedback) {
      setLastFeedback(payload.feedback);
    }
  }, [payload?.feedback]);

  // Capture completed rep data when repCount increments
  useEffect(() => {
    const backendReps = payload?.repCount || 0;
    if (backendReps > currentRepCount) {
      // Rep completed!
      const newRep: RepData = {
        id: backendReps,
        side: payload?.activeSide || '',
        direction: payload?.movementDirection || '',
        maxFlexion: payload?.lastRepMax !== undefined ? Math.max(0, payload.lastRepMax) : (payload?.lastRepPeak !== undefined ? payload.lastRepPeak : payload?.maximumAngle || 0),
        maxExtension: payload?.lastRepMin !== undefined ? Math.abs(Math.min(0, payload.lastRepMin)) : 0,
        rom: payload?.lastRepRom !== undefined ? payload.lastRepRom : payload?.rom || 0,
        quality: payload?.quality || payload?.score || 'Average'
      };
      setRepsHistory(prev => [newRep, ...prev]); // Add to top of list
      setCurrentRepCount(backendReps);
    }
  }, [payload?.repCount, payload?.maximumAngle, payload?.rom, payload?.score, currentRepCount]);

  const currentAngle = payload?.currentAngle || 0;
  const reps = payload?.repCount || 0;
  const state = payload?.exerciseState || 'WAITING';

  return (
    <StepLayout isFullWidth>
      <div className="flex flex-col lg:flex-row gap-6 h-full w-full">
        
        {/* Main Camera View (Clean & Focused) */}
        <div className="flex-[3] relative bg-slate-900 rounded-3xl overflow-hidden shadow-inner flex flex-col min-h-[500px]">
          {isConnected ? (
            <img 
              src="http://localhost:8000/video_feed" 
              alt="Live Vision Stream" 
              className="absolute inset-0 w-full h-full object-contain z-0"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-slate-500">Camera Disconnected</div>
          )}

          {/* Simple overlays directly on camera view */}
          <div className="z-10 absolute top-8 left-8">
            <h4 className="text-white bg-black/50 px-3 py-1 rounded-full font-bold uppercase tracking-widest text-xs">
            {payload?.activeSide ? `${payload.activeSide} ${
                selectedExercise?.category?.toUpperCase() === 'KNEE' ? 'LEG' :
                selectedExercise?.category?.toUpperCase() === 'NECK' ? 'NECK' :
                selectedExercise?.category?.toUpperCase() === 'ANKLE' ? 'FOOT' :
                'ARM'
              } TRACKING` : 'TRACKING'}
            </h4>
          </div>
          
          <div className="z-10 absolute top-8 right-8">
            <h4 className="text-white bg-black/50 px-4 py-2 rounded-2xl font-black tabular-nums text-xl border border-white/10 shadow-lg">
              {Math.round(currentAngle)}°
            </h4>
          </div>

          {/* Floating Feedback Overlay — TOP so it doesn't block ankle/feet */}
          <div className="absolute top-20 w-full flex justify-center z-20 pointer-events-none">
            <AnimatePresence mode="wait">
              {lastFeedback && (
                <motion.div
                  key={lastFeedback}
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                  className="px-10 py-5 rounded-3xl shadow-2xl backdrop-blur-md border border-white/20 bg-black/60 text-white"
                >
                  <span className="text-3xl font-black tracking-tight">{lastFeedback}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          


          {/* Status Overlay (Auto-Pauses) */}
          {payload?.status === 'PAUSED' && (
             <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                <AlertTriangle className="w-16 h-16 text-blue-500 mb-4 animate-pulse" />
                <h3 className="text-3xl font-bold text-white mb-2">
                  {payload?.requireBlueMat && !payload?.patientDetected ? "Blue Mat Required" : "Patient Not Detected"}
                </h3>
                <p className="text-white text-lg font-medium">
                  {payload?.requireBlueMat && !payload?.patientDetected
                    ? "Please stand on the blue mat to continue the exercise."
                    : "Please step into the camera frame to continue."}
                </p>
             </div>
          )}
        </div>

        {/* Right Telemetry Column (Rep Table) */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* Rep Count Header (Condensed for space) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm text-center shrink-0">
            <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4 mb-4">
              <div>
                <h3 className="text-slate-500 font-bold uppercase tracking-wider text-[10px] mb-1">Rep Count</h3>
                <div className="text-5xl font-black text-slate-900">{currentRepCount}</div>
              </div>
              <div className="border-l border-slate-100 pl-4">
                <h3 className="text-slate-500 font-bold uppercase tracking-wider text-[10px] mb-1">Live Angle</h3>
                <div className="text-5xl font-black text-blue-500">{payload?.currentAngle !== undefined ? Math.round(payload.currentAngle) : '--'}°</div>
              </div>
            </div>
            
            <h3 className="text-slate-500 font-bold uppercase tracking-wider text-xs mb-1">Timer</h3>
            <div className="text-3xl font-bold text-slate-700 font-mono">
              {Math.floor(sessionDuration / 60).toString().padStart(2, '0')}:
              {(sessionDuration % 60).toString().padStart(2, '0')}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-center">
              <button 
                onClick={async () => {
                  try {
                    const newState = !payload?.requireBlueMat;
                    await fetch('http://localhost:8000/toggle_blue_mat', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ enabled: newState })
                    });
                  } catch (e) {
                    console.error("Failed to toggle blue mat", e);
                  }
                }}
                className={`font-bold py-2 px-4 rounded-full text-xs uppercase tracking-wider transition-colors ${
                  payload?.requireBlueMat 
                    ? 'bg-blue-500 hover:bg-blue-600 text-white' 
                    : 'bg-blue-100 hover:bg-blue-200 text-blue-700'
                }`}
              >
                {payload?.requireBlueMat ? "Disable Blue Mat" : "Set Blue Mat Reference"}
              </button>
            </div>
          </div>

          {/* Repetition History Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex-1 flex flex-col overflow-hidden">
             <div className="p-6 border-b border-slate-100 flex items-center space-x-3 bg-slate-50">
               <Activity className="w-6 h-6 text-slate-400" />
               <h3 className="text-lg font-black text-slate-800">Repetition History</h3>
             </div>
             
             <div className="flex-1 overflow-y-auto p-4 space-y-3">
               {repsHistory.length === 0 ? (
                 <div className="text-center text-slate-400 font-medium py-10">
                   Complete a repetition to see data here.
                 </div>
               ) : (
                 <AnimatePresence>
                   {repsHistory.map((rep) => (
                      <motion.div 
                        key={rep.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-slate-50 rounded-2xl p-4 border border-slate-100"
                      >
                        <div className="flex justify-between items-center mb-3">
                          <div>
                            <span className="font-black text-lg text-slate-700">Rep {rep.id} {rep.side ? `(${rep.side})` : ''}</span>
                            {rep.direction && (
                              <span className={`ml-2 text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                rep.direction === 'UPWARD' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                              }`}>
                                {rep.direction === 'UPWARD' ? '↑ Upward' : '↓ Downward'}
                              </span>
                            )}
                          </div>
                          <span className={`text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider ${
                             rep.quality === 'Excellent' ? 'bg-emerald-100 text-emerald-700' :
                             rep.quality === 'Good' ? 'bg-blue-100 text-blue-700' :
                             rep.quality === 'Average' ? 'bg-amber-100 text-amber-700' :
                             'bg-rose-100 text-rose-700'
                          }`}>
                            {rep.quality}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <span className="block text-[10px] font-bold text-slate-400 uppercase">Peak Angle</span>
                            <span className="font-black text-slate-700 text-xl">{rep.maxFlexion}°</span>
                          </div>
                        </div>
                      </motion.div>
                   ))}
                 </AnimatePresence>
               )}
             </div>
          </div>
          
          <button 
             onClick={onComplete}
             className="w-full flex items-center justify-center space-x-2 bg-rose-500 hover:bg-rose-600 text-white py-6 rounded-3xl font-black text-xl transition-all shadow-xl shadow-rose-500/20 hover:-translate-y-1"
          >
             <Square className="w-6 h-6 fill-current" />
             <span>Finish Session</span>
          </button>
        </div>
      </div>
    </StepLayout>
  );
};
