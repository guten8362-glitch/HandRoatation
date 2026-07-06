/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import {
  Search,
  Bell,
  Check,
  Shield,
  Wifi,
  Battery,
  AlertTriangle,
  Clock,
  ExternalLink,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    patients,
    setSelectedPatient,
    setCurrentRoute,
    notifications,
    setNotifications,
    devices,
    isSessionRunning,
    liveData,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchResults, setSearchResults] = useState<typeof patients>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filter patients based on query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setSearchResults([]);
    } else {
      const filtered = patients.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.affectedJoint.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setSearchResults(filtered);
    }
  }, [searchQuery, patients]);

  const handlePatientSelect = (patient: typeof patients[0]) => {
    setSelectedPatient(patient);
    setCurrentRoute('patients');
    setSearchQuery('');
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Compute overall hardware status
  const primarySensor = devices.find((d) => d.id === 'ESP-001');
  const isOnline = primarySensor?.status === 'Connected';
  const sensorBattery = isSessionRunning ? liveData.battery : primarySensor?.battery || 0;
  const sensorSignal = isSessionRunning ? liveData.signal : primarySensor?.signal || 0;

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-40" id="main-header">
      {/* Search Bar Block */}
      <div className="relative w-80" id="search-block">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          placeholder="Search patients, ID, or affected joint..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 pl-9 pr-4 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          id="global-search-input"
        />

        {/* Global Search Results Dropdown */}
        {searchResults.length > 0 && (
          <div className="absolute top-11 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2 max-h-80 overflow-y-auto" id="search-results-dropdown">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3 py-1.5">Matches Found</p>
            {searchResults.map((p) => (
              <button
                key={p.id}
                onClick={() => handlePatientSelect(p)}
                className="w-full flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg text-left transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center text-xs font-bold text-blue-600">
                    {p.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-700">{p.name}</p>
                    <p className="text-[10px] text-slate-400">{p.id} • {p.affectedJoint}</p>
                  </div>
                </div>
                <div className="flex items-center text-[10px] font-mono font-semibold text-blue-600">
                  <span>View Profile</span>
                  <ExternalLink className="w-3 h-3 ml-1" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Telemetry and Clinician Utility Block */}
      <div className="flex items-center space-x-6" id="header-right-block">
        {/* Real-time Hardware Telemetry Bar */}
        <div className="hidden lg:flex items-center space-x-3 px-3 py-1 bg-slate-50 border border-slate-200 rounded-full text-xs font-medium" id="header-telemetry-pill">
          <div className="flex items-center space-x-1.5 text-slate-500">
            <Shield className={`w-3.5 h-3.5 ${isOnline ? 'text-blue-600' : 'text-slate-400'}`} />
            <span className="text-[10px] font-mono">ESP32</span>
          </div>
          <span className="h-3 w-[1px] bg-slate-200"></span>
          
          <div className="flex items-center space-x-1.5">
            <Wifi className={`w-3.5 h-3.5 ${isOnline ? 'text-emerald-500' : 'text-slate-300'}`} />
            <span className="text-[10px] text-slate-600 font-mono">
              {isOnline ? `${sensorSignal}dBm` : 'Offline'}
            </span>
          </div>
          <span className="h-3 w-[1px] bg-slate-200"></span>

          <div className="flex items-center space-x-1">
            <Battery className={`w-3.5 h-3.5 ${sensorBattery < 20 ? 'text-rose-500 animate-pulse' : 'text-emerald-500'}`} />
            <span className="text-[10px] text-slate-600 font-mono">
              {isOnline ? `${sensorBattery}%` : '0%'}
            </span>
          </div>

          <span className="h-3.5 w-3.5 flex items-center justify-center relative">
            <span className={`absolute h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-ping' : 'bg-slate-300'}`}></span>
            <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
          </span>
        </div>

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

        {/* Notifications Dropdown */}
        <div className="relative" id="notifications-block">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all relative"
            id="notifications-toggle"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-rose-500 rounded-full border border-white"></span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute top-11 right-0 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-4" id="notifications-dropdown">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <h3 className="text-xs font-bold text-slate-700">Clinical Alerts</h3>
                <button
                  onClick={markAllAsRead}
                  className="text-[10px] font-semibold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
                >
                  <Check className="w-3 h-3" />
                  <span>Mark read</span>
                </button>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-2.5 rounded-xl border text-xs leading-normal transition-all ${
                      n.read ? 'bg-slate-50/50 border-slate-100' : 'bg-blue-50/20 border-blue-100/50 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start space-x-2">
                      {n.type === 'alert' && <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
                      {n.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}
                      {n.type === 'success' && <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 mt-1.5" />}
                      {n.type === 'info' && <div className="h-2 w-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />}
                      
                      <div className="flex-1 min-w-0">
                        <p className={`text-slate-700 ${!n.read && 'font-medium'}`}>{n.message}</p>
                        <span className="text-[9px] text-slate-400 font-mono mt-1 block">{n.time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Clinic Logo Placeholder */}
        <div className="flex items-center space-x-2 border-l border-slate-200 pl-4" id="clinic-logo-header">
          <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white font-black text-xs shadow-md shadow-blue-500/25">
            +
          </div>
          <span className="text-xs font-bold text-slate-800 tracking-tight hidden md:inline">St. Jude</span>
        </div>
      </div>
    </header>
  );
};
