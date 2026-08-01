import React from 'react';
import { StepLayout } from './StepLayout';
import { useApp } from '../../contexts/AppContext';
import { ArrowRight, ArrowLeft, Target, AlertCircle, Info } from 'lucide-react';

interface ExerciseInfoProps {
  onNext: () => void;
  onBack: () => void;
}

export const ExerciseInfo: React.FC<ExerciseInfoProps> = ({ onNext, onBack }) => {
  const { selectedExercise } = useApp();

  if (!selectedExercise) return null;

  return (
    <StepLayout>
      <div className="flex flex-col h-full bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-8 lg:p-12 flex-1 overflow-y-auto">
          <div className="flex items-center space-x-3 mb-6">
            <span className="bg-blue-100 text-blue-700 text-sm font-black px-4 py-1.5 rounded-full uppercase tracking-widest">
              {selectedExercise.targetJoint}
            </span>
          </div>
          
          <h2 className="text-4xl font-black text-slate-900 mb-6">{selectedExercise.name}</h2>
          
          <p className="text-xl text-slate-600 leading-relaxed max-w-3xl mb-12">
            {selectedExercise.description}
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <div className="flex items-center space-x-3 mb-4 text-emerald-600">
                <Target className="w-6 h-6" />
                <h4 className="font-bold uppercase tracking-wider">Clinical Goal</h4>
              </div>
              <p className="text-slate-600 font-medium">Evaluate the active range of motion and identify any postural compensations during standard {selectedExercise.name.toLowerCase()} mechanics.</p>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <div className="flex items-center space-x-3 mb-4 text-amber-600">
                <Info className="w-6 h-6" />
                <h4 className="font-bold uppercase tracking-wider">Expected ROM</h4>
              </div>
              <p className="text-slate-600 font-medium">Full movement through {selectedExercise.targetAngle}° to 180° with smooth, controlled velocity.</p>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <div className="flex items-center space-x-3 mb-4 text-rose-600">
                <AlertCircle className="w-6 h-6" />
                <h4 className="font-bold uppercase tracking-wider">Common Mistakes</h4>
              </div>
              <ul className="text-slate-600 font-medium space-y-2 list-disc list-inside">
                <li>Leaning torso to compensate</li>
                <li>Fast, uncontrolled return</li>
                <li>Incomplete range of motion</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 p-6 border-t border-slate-200 flex items-center justify-between">
          <button 
            onClick={onBack}
            className="flex items-center space-x-2 text-slate-500 hover:text-slate-800 font-bold px-6 py-3 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back</span>
          </button>
          
          <button 
            onClick={onNext}
            className="flex items-center space-x-2 bg-slate-900 hover:bg-blue-600 text-white px-10 py-4 rounded-2xl font-black text-lg transition-all shadow-xl hover:shadow-blue-500/20 hover:-translate-y-1"
          >
            <span>Demonstration</span>
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    </StepLayout>
  );
};
