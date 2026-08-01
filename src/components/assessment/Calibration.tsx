import React, { useEffect, useState } from 'react';
import { StepLayout } from './StepLayout';
import { useVision } from '../../contexts/VisionContext';
import { CheckCircle2, Loader2, ArrowLeft, Camera, UserCheck } from 'lucide-react';

interface CalibrationProps {
  onComplete: () => void;
  onBack: () => void;
}

export const Calibration: React.FC<CalibrationProps> = ({ onComplete, onBack }) => {
  const { isConnected, payload } = useVision();
  
  // Note: we might not have a lighting property coming from the backend properly yet. Let's make it more resilient.
  // We'll consider distance and body visibility as the primary blockers for calibration readiness.
  const isDistanceGood = payload?.distance === 'GOOD';
  const isBodyVisible = payload?.bodyVisible === true;
  const isReadyForCalib = isDistanceGood && isBodyVisible;
  
  const isCalibrated = payload?.calibrated;

  // Handle countdown when ready and not yet calibrated (though backend calibrates fast, we add a UI delay for UX)
  useEffect(() => {
    if (isCalibrated) {
      // Backend says we are calibrated. We show success briefly then advance.
      const t = setTimeout(() => {
        onComplete();
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [isCalibrated, onComplete]);

  return (
    <StepLayout
      title="System Calibration"
      subtitle="Locking in reference pose and establishing biomechanical baseline."
    >
      <div className="flex flex-col lg:flex-row gap-6 mt-4 h-full">
        
        {/* Camera Feed for visual feedback */}
        <div className="flex-1 bg-slate-900 rounded-3xl overflow-hidden relative shadow-inner border-4 border-slate-800 flex items-center justify-center min-h-[400px]">
          {isConnected ? (
            <img 
              src="http://localhost:8000/video_feed" 
              alt="Live Vision Stream" 
              className="w-full h-full object-contain opacity-80"
            />
          ) : (
            <div className="text-slate-500 flex flex-col items-center">
              <Camera className="w-12 h-12 mb-2 opacity-40" />
              <p>Camera Offline</p>
            </div>
          )}
          
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
             <UserCheck className={`w-64 h-64 ${isReadyForCalib ? 'text-emerald-500/30' : 'text-slate-500/20'} transition-colors duration-500`} strokeWidth={1} />
          </div>
        </div>

        {/* Checklist Panel */}
        <div className="w-full lg:w-96 bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col justify-between">
          <div className="w-full space-y-4 mb-8">
            <ChecklistItem label="Depth & Distance" active={isDistanceGood} />
            <ChecklistItem label="Body Segmentation" active={isBodyVisible} />
            <ChecklistItem label="Reference Pose Locked" active={isCalibrated || false} isLast />
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {isCalibrated ? (
              <div className="flex flex-col items-center text-emerald-500 animate-fade-in">
                <CheckCircle2 className="w-16 h-16 mb-4" />
                <h3 className="text-2xl font-black text-center">Calibration Successful</h3>
                <p className="text-slate-500 font-medium mt-2">Starting exercise...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center text-blue-500">
                {isReadyForCalib ? (
                   <div className="text-center animate-pulse">
                     <h3 className="text-3xl font-black mb-2">Hold Still</h3>
                     <p className="text-slate-500 font-medium">Acquiring baseline...</p>
                   </div>
                ) : (
                   <div className="flex flex-col items-center text-amber-500">
                     <Loader2 className="w-12 h-12 mb-4 animate-spin" />
                     <h3 className="text-xl font-bold text-center">Adjust Position</h3>
                     <p className="text-slate-500 font-medium mt-2 text-center text-sm">
                       {payload?.distance === 'MOVE_BACK' ? "Step backward so your full body is visible." : 
                        payload?.distance === 'MOVE_FORWARD' ? "Step forward into the frame." : 
                        "Please assume the starting position."}
                     </p>
                   </div>
                )}
              </div>
            )}
          </div>

          {!isCalibrated && (
            <div className="mt-8 flex justify-center">
              <button onClick={onBack} className="text-slate-400 font-bold hover:text-slate-600 transition-colors flex items-center space-x-2">
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Positioning</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </StepLayout>
  );
};

const ChecklistItem = ({ label, active, isLast = false }: { label: string, active: boolean, isLast?: boolean }) => (
  <div className={`flex items-center justify-between p-4 rounded-2xl border ${active ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-slate-50 border-slate-100 text-slate-400'} transition-colors duration-500`}>
    <span className="font-bold">{label}</span>
    {active ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <div className="w-6 h-6 rounded-full border-2 border-slate-200" />}
  </div>
);
