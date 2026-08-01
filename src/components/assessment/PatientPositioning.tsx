import React, { useEffect, useState } from 'react';
import { StepLayout } from './StepLayout';
import { useVision } from '../../contexts/VisionContext';
import { useApp } from '../../contexts/AppContext';
import { Camera, AlertTriangle, Loader2 } from 'lucide-react';

interface PatientPositioningProps {
  onNext: () => void;
  onBack: () => void;
}

export const PatientPositioning: React.FC<PatientPositioningProps> = ({ onNext, onBack }) => {
  const { isConnected, payload } = useVision();
  const { selectedExercise } = useApp();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    // Set positioning exercise on mount to track arm before starting rep counter
    if (selectedExercise) {
      fetch('http://localhost:8000/set_positioning_exercise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exercise_name: selectedExercise.name })
      }).catch(console.error);
    }
  }, [selectedExercise]);

  const currentAngle = payload?.currentAngle || 0;
  const isDistanceGood = payload?.distance === 'GOOD';
  const isBodyVisible = payload?.bodyVisible === true;

  // Limb straightness check removed per user request to focus on functionalities
  const isReady = isDistanceGood && isBodyVisible;

  const category = selectedExercise?.category || 'Elbow';
  let jointName = 'Arm';
  if (category === 'Knee') jointName = 'Leg';
  if (category === 'Neck') jointName = 'Neck';

  // Voice Guidance State
  const [lastSpeech, setLastSpeech] = useState<string>('');

  const speak = (text: string) => {
    if (text !== lastSpeech && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Cancel any ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1; // Slightly faster for responsiveness
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
      setLastSpeech(text);
    }
  };

  useEffect(() => {
    if (!payload) return;
    
    let timer: NodeJS.Timeout;
    
    // Determine what to say
    if (!isBodyVisible) {
      speak("Please step into the frame.");
    } else if (payload.distance === 'MOVE_BACK') {
      speak("Please step back to about four meters.");
    } else if (payload.distance === 'MOVE_FORWARD') {
      speak("Please come a little closer.");
    } else if (isReady && countdown === null) {
      speak("Perfect. Hold still.");
      // Start countdown
      setCountdown(3);
    } 
    
    if (!isReady && countdown !== null) {
      // Abort countdown if patient moves out of position
      setCountdown(null);
    }

    if (countdown !== null && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
    } else if (countdown === 0 && !hasStarted) {
      // Countdown finished, auto-start exercise
      setHasStarted(true);
      onNext();
    }

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, countdown, hasStarted]);

  return (
    <StepLayout
      title="Positioning"
      subtitle={`Stand sideways to the camera. Ensure your entire ${jointName.toLowerCase()} is visible.`}
    >
      <div className="flex flex-col lg:flex-row gap-6 mt-4 h-full">
        
        {/* Camera Feed */}
        <div className="flex-1 bg-slate-900 rounded-3xl overflow-hidden relative shadow-inner border-4 border-slate-800 flex items-center justify-center min-h-[500px]">
          {isConnected ? (
            <>
              <img 
                src="http://localhost:8000/video_feed" 
                alt="Live Vision Stream" 
                className="w-full h-full object-cover rounded-3xl"
              />
              
              {/* 3D Parking Sensor Overlay */}
              {payload && (
                <div 
                  className="absolute inset-x-8 bottom-8 top-1/2 pointer-events-none flex flex-col items-center justify-end overflow-hidden rounded-b-3xl"
                  style={{ perspective: '600px' }}
                >
                   <div 
                     className="relative w-full max-w-md h-full border-x-4 border-dashed border-amber-400/60" 
                     style={{ transform: 'rotateX(60deg)', transformOrigin: 'bottom' }}
                   >
                      {/* Zones */}
                      {/* Danger Zone (Too Far / Ratio < 0.2) mapped to top 20% */}
                      <div className="absolute top-0 w-full h-[20%] bg-red-500/30 border-b-2 border-red-500/50" />
                      {/* Sweet Spot (Good / Ratio 0.2 - 0.5) mapped to middle 60% */}
                      <div className="absolute top-[20%] w-full h-[60%] bg-emerald-500/30 border-b-2 border-emerald-500/50" />
                      {/* Danger Zone (Too Close / Ratio > 0.5) mapped to bottom 20% */}
                      <div className="absolute bottom-0 w-full h-[20%] bg-red-500/30" />
                      
                      {/* Dynamic Sliding Indicator */}
                      {payload.distanceRatio !== undefined && (
                        <div 
                          className={`absolute w-full h-3 shadow-[0_0_20px_rgba(255,255,255,0.8)] transition-all duration-300 ${isDistanceGood ? 'bg-emerald-400' : 'bg-red-500'}`}
                          style={{ 
                            // Map ratio 0.05 to 2.50 onto 0% to 100% of the track
                            top: `${Math.max(0, Math.min(100, (payload.distanceRatio - 0.05) / (2.50 - 0.05) * 100))}%` 
                          }}
                        />
                      )}
                   </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-slate-500 flex flex-col items-center">
              <Camera className="w-12 h-12 mb-2 opacity-40" />
              <p>Camera Offline</p>
            </div>
          )}
          
          {/* Countdown Overlay */}
          {countdown !== null && countdown > 0 && (
            <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center backdrop-blur-sm transition-all duration-300">
              <h2 className="text-white text-3xl font-bold mb-4 tracking-wider">POSITION DETECTED</h2>
              <div className="text-white text-9xl font-black tabular-nums drop-shadow-2xl animate-pulse">
                {countdown}
              </div>
              <p className="text-white/80 mt-4 text-xl font-medium">Starting exercise...</p>
            </div>
          )}
        </div>

        {/* Instructions Panel */}
        <div className="w-full lg:w-80 bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-black text-slate-900 mb-6">Setup Checklist</h3>
            
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl flex items-start space-x-4 border transition-colors ${isBodyVisible ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                <div className={`p-2 rounded-full ${isBodyVisible ? 'bg-emerald-100' : 'bg-slate-200'}`}>
                  {isBodyVisible ? <CheckIcon /> : <Loader2 className="w-5 h-5 animate-spin" />}
                </div>
                <div>
                  <h4 className="font-bold">{jointName} Visible</h4>
                  <p className="text-sm opacity-80 font-medium mt-1">
                    {isBodyVisible ? "Good visibility." : "Stand in frame."}
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded-2xl flex flex-col border transition-colors ${isDistanceGood ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                <div className="flex items-start space-x-4 mb-4">
                  <div className={`p-2 rounded-full ${isDistanceGood ? 'bg-emerald-100' : 'bg-slate-200'}`}>
                    {isDistanceGood ? <CheckIcon /> : <AlertTriangle className="w-5 h-5 text-amber-500" />}
                  </div>
                  <div>
                    <h4 className="font-bold">Distance Sensor</h4>
                    <p className="text-sm opacity-80 font-medium mt-1">
                      {payload?.distance === 'MOVE_BACK' ? "Step Back (Too Close)" : payload?.distance === 'MOVE_FORWARD' ? "Come Closer (Too Far)" : isDistanceGood ? "Perfect Distance" : "Analyzing..."}
                    </p>
                  </div>
                </div>

                {/* Car Parking Sensor Bar UI */}
                <div className="w-full relative h-4 bg-slate-200 rounded-full overflow-hidden flex shadow-inner">
                  {/* Danger Zone (Too Far) */}
                  <div className="h-full bg-red-400" style={{ width: '10%' }}></div>
                  {/* Sweet Spot (Good) */}
                  <div className="h-full bg-emerald-400" style={{ width: '60%' }}></div>
                  {/* Danger Zone (Too Close) */}
                  <div className="h-full bg-red-400" style={{ width: '30%' }}></div>
                  
                  {/* The Indicator */}
                  {payload?.distanceRatio !== undefined && (
                    <div 
                      className="absolute top-0 bottom-0 w-2 bg-slate-900 rounded-full shadow-lg border-2 border-white transition-all duration-300"
                      style={{ left: `clamp(0%, ${payload.distanceRatio * 100}%, 98%)` }}
                    />
                  )}
                </div>
              </div>

              {/* Limb straight check removed */}
            </div>
          </div>
          
          <div className="mt-8 text-center text-slate-400 font-medium text-sm">
            Exercise will start automatically when position is correct.
            <button onClick={onBack} className="mt-6 w-full text-slate-400 font-bold hover:text-slate-600 transition-colors text-center">
              Go Back
            </button>
          </div>
        </div>
      </div>
    </StepLayout>
  );
};

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
  </svg>
);
