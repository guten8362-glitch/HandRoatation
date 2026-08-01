import React from 'react';
import { StepLayout } from './StepLayout';
import { useApp } from '../../contexts/AppContext';
import { CheckCircle2, RotateCcw, ArrowRight, Activity, Clock, Target } from 'lucide-react';
import { motion } from 'motion/react';

interface ExerciseSummaryProps {
  onRepeat: () => void;
  onNextExercise: () => void;
  onFinish: () => void;
}

export const ExerciseSummary: React.FC<ExerciseSummaryProps> = ({ onRepeat, onNextExercise, onFinish }) => {
  const { lastCompletedSession, selectedExercise } = useApp();

  if (!lastCompletedSession) return null;

  const { duration, reps, maxAngle, rom, quality = 100 } = lastCompletedSession;

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <StepLayout>
      <div className="flex flex-col h-full bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm p-8 lg:p-12">
        
        <div className="text-center mb-12">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle2 className="w-10 h-10" />
          </motion.div>
          <h2 className="text-4xl font-black text-slate-900 mb-2">Assessment Complete</h2>
          <p className="text-xl text-slate-500 font-medium">{selectedExercise?.name} - Data logged successfully.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          <StatCard icon={<Activity />} label="Quality Score" value={`${quality}/100`} color="text-blue-500" />
          <StatCard icon={<Target />} label="Range of Motion" value={`${rom}°`} color="text-emerald-500" />
          <StatCard icon={<RotateCcw />} label="Reps Completed" value={`${reps}`} color="text-purple-500" />
          <StatCard icon={<Clock />} label="Duration" value={formatTime(duration)} color="text-amber-500" />
        </div>

        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 mb-auto">
          <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Doctor's Notes (Optional)</h4>
          <textarea 
            className="w-full bg-white border border-slate-200 rounded-xl p-4 min-h-[100px] text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
            placeholder="Add clinical observations here..."
          />
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-8 pt-8 border-t border-slate-100">
          <button 
            onClick={onRepeat}
            className="w-full md:w-auto px-8 py-4 rounded-2xl font-bold text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            Repeat Exercise
          </button>
          
          <div className="flex w-full md:w-auto gap-4">
            <button 
              onClick={onNextExercise}
              className="flex-1 md:flex-none px-8 py-4 rounded-2xl font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors"
            >
              Next Exercise
            </button>
            <button 
              onClick={onFinish}
              className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-xl hover:shadow-slate-900/20"
            >
              <span>Finish Session</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
        
      </div>
    </StepLayout>
  );
};

const StatCard = ({ icon, label, value, color }: { icon: any, label: string, value: string, color: string }) => (
  <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm flex flex-col items-center text-center">
    <div className={`mb-3 ${color}`}>{icon}</div>
    <span className="text-3xl font-black text-slate-900 mb-1">{value}</span>
    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
  </div>
);
