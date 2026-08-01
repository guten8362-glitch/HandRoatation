/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import {
  Shield,
  Clock,
  ArrowLeft,
  Home
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    currentRoute,
    setCurrentRoute,
  } = useApp();

  const [currentTime, setCurrentTime] = useState(new Date());

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Update clock every second

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-40" id="main-header">
      {/* Left Navigation */}
      <div className="w-80 flex items-center space-x-4">
        <button 
          onClick={() => setCurrentRoute('dashboard')}
          className="group flex items-center space-x-2 text-slate-500 hover:text-indigo-600 transition-colors"
          title="Home Dashboard"
        >
          <div className="bg-slate-100 p-2 rounded-xl group-hover:bg-indigo-100 transition-colors">
            <Home className="w-5 h-5" />
          </div>
        </button>
        
        {currentRoute !== 'live-session' && currentRoute !== 'dashboard' && (
          <button 
            onClick={() => setCurrentRoute('live-session')}
            className="group flex items-center space-x-2 text-slate-500 hover:text-slate-900 transition-colors"
          >
            <div className="bg-slate-100 p-2 rounded-xl group-hover:bg-slate-200 transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">Back</span>
          </button>
        )}
      </div>

      {/* Right Telemetry and Clinician Utility Block */}
      <div className="flex items-center space-x-6" id="header-right-block">
        {/* Real-time Hardware Telemetry Bar */}

        {/* Professional Monospaced Clock */}
        <div className="flex items-center space-x-2 text-slate-500" id="header-clock">
          <Clock className="w-4 h-4 text-slate-400" />
          <span className="font-mono text-xs font-semibold tracking-tight text-slate-600">
            {currentTime.toLocaleTimeString('en-US', { hour12: false })}
          </span>
          <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
            ({currentTime.toLocaleDateString('en-US', { month: 'short', day: '2-digit' })})
          </span>
        </div>

      </div>
    </header>
  );
};
