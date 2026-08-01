import React from 'react';
import { useApp } from '../contexts/AppContext';
import { useVision } from '../contexts/VisionContext';
import {
  Activity,
  Award,
  TrendingUp,
  Camera,
  FileText,
  CheckCircle,
  PlayCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export const Dashboard: React.FC = () => {
  const { setCurrentRoute } = useApp();
  const { isConnected, payload } = useVision();

  // Recharts Static Data
  const recoveryTrendData = [
    { month: 'Jan', Elbow: 45, Knee: 30, Neck: 55 },
    { month: 'Feb', Elbow: 50, Knee: 35, Neck: 58 },
    { month: 'Mar', Elbow: 58, Knee: 48, Neck: 62 },
    { month: 'Apr', Elbow: 65, Knee: 55, Neck: 70 },
    { month: 'May', Elbow: 72, Knee: 68, Neck: 78 },
    { month: 'Jun', Elbow: 80, Knee: 75, Neck: 82 },
  ];

  const recentReports = [
    { time: '09:00 AM', id: 'REP-001', joint: 'Elbow (Right)', quality: '95%' },
    { time: '10:30 AM', id: 'REP-002', joint: 'Knee (Right)', quality: '88%' },
    { time: '01:00 PM', id: 'REP-003', joint: 'Knee (Left)', quality: '92%' },
    { time: '03:00 PM', id: 'REP-004', joint: 'Neck', quality: '78%' },
  ];

  return (
    <div className="space-y-8" id="dashboard-root">
      {/* System Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-6 shadow-sm gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Clinical Dashboard</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Orthopedic Motion Assessment Platform (Camera-Only Mode)
          </p>
        </div>
        
        <button 
          onClick={() => setCurrentRoute('live-session')}
          className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl font-black transition-all shadow-xl shadow-blue-600/20 hover:-translate-y-1"
        >
          <PlayCircle className="w-6 h-6" />
          <span>Quick Start Assessment</span>
        </button>
      </div>

      {/* Vital Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className={`p-3 rounded-xl ${isConnected ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Vision Engine</p>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">{isConnected ? 'Online' : 'Offline'}</h3>
            <p className={`text-[10px] font-semibold mt-1 ${isConnected ? 'text-emerald-650' : 'text-rose-650'}`}>
              {isConnected ? `${payload?.fps || 0} FPS Processing` : 'Check Python Server'}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Today's Assessments</p>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">12</h3>
            <p className="text-[10px] text-blue-600 font-semibold mt-1">All data synced</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Average ROM</p>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">82%</h3>
            <p className="text-[10px] text-indigo-650 font-semibold mt-1">Across all patients</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Avg Quality Score</p>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">88/100</h3>
            <p className="text-[10px] text-amber-650 font-semibold flex items-center mt-1">
              Excellent overall
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 flex flex-col h-[340px]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">Recovery Vectors (%)</h3>
              <p className="text-[10px] text-slate-400">Average joint range extension percentage by type</p>
            </div>
          </div>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={recoveryTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorElbow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" stroke="#94A3B8" tickLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} domain={[0, 100]} />
                <Tooltip />
                <Area type="monotone" dataKey="Elbow" stroke="#2563EB" strokeWidth={2} fillOpacity={1} fill="url(#colorElbow)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Reports */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col h-[340px]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">Recent Sessions</h3>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto pr-2">
            {recentReports.map((report, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-700">{report.id}</h4>
                    <p className="text-[10px] text-slate-400 font-medium">{report.joint}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-mono text-blue-600 font-bold">{report.time}</span>
                  <p className="text-[10px] font-bold text-emerald-600 mt-1">Score: {report.quality}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
