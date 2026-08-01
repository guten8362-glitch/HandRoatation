/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../contexts/AppContext';
import { PageRoute } from '../types';
import {
  LayoutDashboard,
  Activity,
  FileText,
  Cpu,
  TrendingUp,
  HeartPulse,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';

interface SidebarItem {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<any>;
}

export const Sidebar: React.FC = () => {
  const { currentRoute, setCurrentRoute } = useApp();

  const sidebarItems: SidebarItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'live-session', label: 'Live Session', icon: Activity },
    { id: 'patients-list', label: 'Patients', icon: Users },
    { id: 'reports', label: 'Clinical Reports', icon: FileText },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },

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
            Angle Detection
          </h1>
          <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase mt-0.5">
            Clinical Suite
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2">Clinical Menu</div>
        {sidebarItems.map((item) => {
          const isActive = currentRoute === item.id || (item.id === 'patients-list' && (currentRoute === 'patient-profile' || currentRoute === 'patient-registration'));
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

    </aside>
  );
};
