/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../contexts/AppContext';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { TrendingUp, Users, Activity, BarChart3, HelpCircle } from 'lucide-react';

export const Analytics: React.FC = () => {
  const { patients } = useApp();

  const jointVolumeData = [
    { name: 'Elbow', value: 45, fill: '#2563EB' },
    { name: 'Knee', value: 35, fill: '#0EA5E9' },
    { name: 'Neck', value: 20, fill: '#10B981' },
  ];

  const recoverySpeedData = [
    { week: 'Wk 1', Elbow: 15, Knee: 10, Neck: 8 },
    { week: 'Wk 2', Elbow: 30, Knee: 25, Neck: 20 },
    { week: 'Wk 3', Elbow: 48, Knee: 45, Neck: 32 },
    { week: 'Wk 4', Elbow: 65, Knee: 60, Neck: 45 },
    { week: 'Wk 5', Elbow: 78, Knee: 75, Neck: 58 },
    { week: 'Wk 6', Elbow: 88, Knee: 85, Neck: 70 },
    { week: 'Wk 7', Elbow: 95, Knee: 92, Neck: 80 },
    { week: 'Wk 8', Elbow: 98, Knee: 95, Neck: 88, Elbow_Projected: 98, Knee_Projected: 95, Neck_Projected: 88 },
    { week: 'Wk 9', Elbow_Projected: 99, Knee_Projected: 97, Neck_Projected: 92 },
    { week: 'Wk 10', Elbow_Projected: 100, Knee_Projected: 98, Neck_Projected: 95 },
    { week: 'Wk 11', Elbow_Projected: 100, Knee_Projected: 99, Neck_Projected: 97 },
    { week: 'Wk 12', Elbow_Projected: 100, Knee_Projected: 100, Neck_Projected: 99 },
  ];

  const sessionTrendData = [
    { month: 'Jan', count: 180 },
    { month: 'Feb', count: 210 },
    { month: 'Mar', count: 245 },
    { month: 'Apr', count: 290 },
    { month: 'May', count: 340 },
    { month: 'Jun', count: 310 },
    { month: 'Jul', count: 355 },
  ];

  // Dummy calendar grid vectors for a heat map
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const timeslots = ['09 AM', '11 AM', '01 PM', '03 PM', '05 PM'];

  const getHeatColor = (dayIndex: number, timeIndex: number) => {
    const val = (dayIndex * 3 + timeIndex * 5) % 9;
    if (val > 6) return 'bg-blue-600';
    if (val > 4) return 'bg-blue-400';
    if (val > 2) return 'bg-blue-200';
    return 'bg-blue-50';
  };

  return (
    <div className="space-y-6 animate-fade-in" id="analytics-root">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-5 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Clinical Practice Analytics</h2>
          <p className="text-xs text-slate-500 mt-1">
            Audit patient rehabilitation speed, track focal joint metrics, and analyze clinical treatment density.
          </p>
        </div>
        <div className="flex items-center space-x-1 bg-blue-50 text-blue-600 font-bold px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider border border-blue-100">
          <BarChart3 className="w-4 h-4" />
          <span>Practice Insights Panel</span>
        </div>
      </div>

      {/* Analytics Core Charts Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: ROM Rehabilitation Rate */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-[320px] flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-xs font-bold text-slate-800 font-sans">ROM Restoration Curve & Predictions (%)</h3>
              <p className="text-[10px] text-slate-400">Historical recovery vs Projected future trajectory</p>
            </div>
            <div className="flex space-x-3 text-[10px] font-mono font-bold text-slate-500">
              <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-blue-600 mr-1" />Elbow</span>
              <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-sky-400 mr-1" />Knee</span>
              <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-emerald-400 mr-1" />Neck</span>
            </div>
          </div>

          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={recoverySpeedData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="week" stroke="#94A3B8" tickLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '12px' }} />
                <Line type="monotone" dataKey="Elbow" stroke="#2563EB" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="Elbow_Projected" stroke="#2563EB" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                <Line type="monotone" dataKey="Knee" stroke="#0EA5E9" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="Knee_Projected" stroke="#0EA5E9" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                <Line type="monotone" dataKey="Neck" stroke="#10B981" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="Neck_Projected" stroke="#10B981" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Clinic Session Volumes over Months */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-[320px] flex flex-col">
          <div>
            <h3 className="text-xs font-bold text-slate-800 font-sans">Monthly Clinical Sessions Volume</h3>
            <p className="text-[10px] text-slate-400">Total physical sets processed through clinic BLE trackers</p>
          </div>

          <div className="flex-1 w-full text-xs mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionTrendData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" stroke="#94A3B8" tickLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '12px' }} />
                <Bar dataKey="count" fill="#2563EB" fillOpacity={0.85} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Joint distribution Pie & Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Joint Type distribution Pie */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-5 flex flex-col justify-between h-[340px]">
          <div>
            <h3 className="text-xs font-bold text-slate-800 font-sans">Joint Focus Distribution</h3>
            <p className="text-[10px] text-slate-400">Ratio of focus joints currently in active therapy</p>
          </div>

          <div className="flex items-center justify-center py-4 relative">
            <svg viewBox="0 0 200 200" className="w-36 h-36">
              {/* Simple stylized SVG Donut chart representation to ensure maximum responsiveness */}
              <circle cx="100" cy="100" r="70" fill="none" stroke="#F1F5F9" strokeWidth="20" />
              {/* Elbow Segment (45%) */}
              <circle cx="100" cy="100" r="70" fill="none" stroke="#2563EB" strokeWidth="20" strokeDasharray="197 440" strokeDashoffset="0" transform="rotate(-90 100 100)" />
              {/* Knee Segment (35%) */}
              <circle cx="100" cy="100" r="70" fill="none" stroke="#0EA5E9" strokeWidth="20" strokeDasharray="154 440" strokeDashoffset="-197" transform="rotate(-90 100 100)" />
              {/* Neck Segment (20%) */}
              <circle cx="100" cy="100" r="70" fill="none" stroke="#10B981" strokeWidth="20" strokeDasharray="88 440" strokeDashoffset="-351" transform="rotate(-90 100 100)" />
              <g className="text-center">
                <text x="100" y="105" textAnchor="middle" className="text-sm font-extrabold fill-slate-800">Elbow</text>
                <text x="100" y="120" textAnchor="middle" className="text-[9px] font-mono fill-slate-400">Lead Focus</text>
              </g>
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold text-slate-500 font-mono">
            <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-blue-600 mr-2" />Elbow: 45%</span>
            <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-sky-400 mr-2" />Knee: 35%</span>
            <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-emerald-400 mr-2" />Neck: 20%</span>
          </div>
        </div>

        {/* Heatmap density map */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-7 flex flex-col justify-between h-[340px]">
          <div>
            <h3 className="text-xs font-bold text-slate-800 font-sans">Hourly Clinic Session Density</h3>
            <p className="text-[10px] text-slate-400">Peak physical set activity density timeslots across weekdays</p>
          </div>

          {/* Grid display */}
          <div className="space-y-2 mt-4" id="heatmap-grid">
            {/* Headers */}
            <div className="flex text-[9px] font-bold text-slate-400 font-mono text-center">
              <span className="w-12 shrink-0"></span>
              {timeslots.map((t, idx) => (
                <span key={idx} className="flex-1">{t}</span>
              ))}
            </div>

            {/* Days rows */}
            {daysOfWeek.map((day, dayIdx) => (
              <div key={dayIdx} className="flex items-center text-[10px] font-bold text-slate-500 font-mono">
                <span className="w-12 shrink-0 text-left">{day}</span>
                <div className="flex-1 flex gap-1.5 h-6">
                  {timeslots.map((_, timeIdx) => (
                    <div
                      key={timeIdx}
                      className={`flex-1 rounded-lg ${getHeatColor(dayIdx, timeIdx)} border border-white/40 transition-all`}
                      title="Therapy volume block"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Map legend */}
          <div className="flex justify-end items-center space-x-2 text-[9px] font-bold font-mono text-slate-400 pt-3 border-t border-slate-200">
            <span>Low Intensity</span>
            <span className="h-3.5 w-3.5 bg-blue-50 rounded" />
            <span className="h-3.5 w-3.5 bg-blue-200 rounded" />
            <span className="h-3.5 w-3.5 bg-blue-400 rounded" />
            <span className="h-3.5 w-3.5 bg-blue-600 rounded" />
            <span>Peak Activity</span>
          </div>
        </div>
      </div>
    </div>
  );
};
