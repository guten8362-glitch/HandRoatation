import React from 'react';
import { StepLayout } from './StepLayout';
import { useApp } from '../../contexts/AppContext';
import { ArrowRight, Activity } from 'lucide-react';

interface ExerciseSelectionProps {
  onSelect: (exercise: any) => void;
}

export const ExerciseSelection: React.FC<ExerciseSelectionProps> = ({ onSelect }) => {
  const { exerciseLibrary, setSelectedExercise } = useApp();

  const handleSelect = (exercise: any) => {
    setSelectedExercise(exercise);
    onSelect(exercise);
  };

  return (
    <StepLayout 
      title="Select Assessment" 
      subtitle="Choose the clinical movement pattern you wish to evaluate."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-2">
        {exerciseLibrary.map((ex) => (
          <button
            key={ex.id}
            onClick={() => handleSelect(ex)}
            className="bg-white border-2 border-slate-100 rounded-3xl p-6 text-left hover:border-blue-500 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group flex flex-col justify-between h-64"
          >
            <div>
              <div className="flex items-start justify-between mb-4">
                <div className="bg-blue-50 text-blue-600 p-3 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Activity className="w-8 h-8" />
                </div>
                <span className="bg-slate-100 text-slate-500 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  {ex.targetJoint}
                </span>
              </div>
              <h3 className="text-2xl font-black text-slate-900">{ex.name}</h3>
              <p className="text-slate-500 mt-2 line-clamp-2">{ex.description}</p>
            </div>
            
            <div className="flex items-center justify-between border-t border-slate-50 pt-4 mt-4">
              <div className="flex space-x-4 text-sm font-medium text-slate-400">
                <span>{ex.reps} Reps</span>
                <span>•</span>
                <span>Est. 2 Min</span>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 transition-colors" />
            </div>
          </button>
        ))}
      </div>
    </StepLayout>
  );
};
