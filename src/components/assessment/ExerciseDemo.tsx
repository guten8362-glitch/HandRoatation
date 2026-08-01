import React from 'react';
import { StepLayout } from './StepLayout';
import { useApp } from '../../contexts/AppContext';
import { CheckCircle2, PlayCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface ExerciseDemoProps {
  onNext: () => void;
  onBack: () => void;
}

export const ExerciseDemo: React.FC<ExerciseDemoProps> = ({ onNext, onBack }) => {
  const { selectedExercise } = useApp();

  return (
    <StepLayout
      title="Exercise Demonstration"
      subtitle="Ensure the patient understands the movement pattern before proceeding."
    >
      <div className="flex flex-col flex-1 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden mt-4">
        
        <div className="flex-1 flex flex-col items-center justify-center p-8 relative bg-slate-50">
          {/* Animated SVG Placeholder for Demonstration */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            <motion.div
              animate={{
                rotate: [0, 45, 0],
              }}
              transition={{
                duration: 4,
                ease: "easeInOut",
                repeat: Infinity,
              }}
              className="w-2 h-40 bg-blue-500 rounded-full origin-bottom"
            />
            <div className="absolute w-6 h-6 bg-slate-800 rounded-full bottom-[-12px]" />
            <div className="absolute w-40 h-2 bg-slate-300 rounded-full bottom-[-4px] left-[-20px] -z-10" />
          </div>
          <div className="mt-8 flex items-center space-x-2 text-slate-500 font-medium bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100">
            <PlayCircle className="w-5 h-5 text-blue-500" />
            <span>Simulation: {selectedExercise?.name}</span>
          </div>
        </div>

        <div className="p-8 border-t border-slate-100 bg-white text-center">
          <p className="text-slate-600 mb-8 max-w-lg mx-auto font-medium">
            Instruct the patient to perform this movement smoothly, avoiding sudden jerks. Ensure they do not use compensatory movements.
          </p>
          
          <button 
            onClick={onNext}
            className="flex items-center justify-center space-x-3 w-full md:w-auto mx-auto bg-emerald-500 hover:bg-emerald-600 text-white px-12 py-4 rounded-2xl font-black text-lg transition-all shadow-xl shadow-emerald-500/20 hover:-translate-y-1"
          >
            <CheckCircle2 className="w-6 h-6" />
            <span>Patient Understands</span>
          </button>
          
          <button onClick={onBack} className="mt-4 text-slate-400 font-bold hover:text-slate-600 transition-colors">
            Go Back
          </button>
        </div>
      </div>
    </StepLayout>
  );
};
