/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../contexts/AppContext';
import { PageRoute } from '../types';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Activity,
  BookOpen,
  FileText,
  Cpu,
  TrendingUp,
  Settings,
  HeartPulse,
} from 'lucide-react';
import { motion } from 'motion/react';

interface SidebarItem {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<any>;
}

export const Sidebar: React.FC = () => {
  const { currentRoute, setCurrentRoute, hospitalName, clinicianName } = useApp();

  const sidebarItems: SidebarItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'patients', label: 'Patients', icon: Users },
    { id: 'assessment', label: 'Clinical Assessment', icon: ClipboardCheck },
    { id: 'live-session', label: 'Live Session', icon: Activity },
    { id: 'exercise-library', label: 'Exercise Library', icon: BookOpen },
    { id: 'reports', label: 'Clinical Reports', icon: FileText },
    { id: 'devices', label: 'IoT Devices', icon: Cpu },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0" id="main-sidebar">
      {/* Brand Header */}
      <div className="p-6 flex items-center gap-3" id="logo-container">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
          <HeartPulse className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">
            PhysioMotion
          </h1>
          <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase mt-0.5">
            Clinical Suite
          </p>
        </div>
      </div>

      {/* Hospital Node Detail */}
      <div className="px-6 py-3 bg-[#F8FAFC] border-y border-slate-200">
        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Active Station</p>
        <p className="text-xs font-semibold text-slate-600 truncate">{hospitalName}</p>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2">Clinical Menu</div>
        {sidebarItems.map((item) => {
          const isActive = currentRoute === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              id={`sidebar-link-${item.id}`}
              onClick={() => setCurrentRoute(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors relative cursor-pointer ${
                isActive
                  ? 'text-blue-700 bg-blue-50 border border-blue-100 shadow-sm font-semibold'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Clinician Profile Node */}
      <div className="p-4 mt-auto border-t border-slate-200 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 border-2 border-white shadow-sm flex items-center justify-center text-slate-600 font-bold text-xs uppercase shrink-0">
            {clinicianName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'RC'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-slate-900 truncate">{clinicianName}</p>
            <p className="text-[10px] text-slate-500 font-medium">Orthopedics Lead</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
