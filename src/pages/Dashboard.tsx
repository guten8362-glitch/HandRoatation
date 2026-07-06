/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../contexts/AppContext';
import {
  Users,
  Activity,
  Award,
  AlertCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  Cpu,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';

export const Dashboard: React.FC = () => {
  const { patients, setSelectedPatient, setCurrentRoute, devices, notifications } = useApp();

  // Compute active telemetry counts
  const connectedCount = devices.filter((d) => d.status === 'Connected').length;
  const activePatients = patients.filter((p) => p.status === 'Active');
  const avgProgress = Math.round(patients.reduce((acc, p) => acc + p.progress, 0) / patients.length);

  // Recharts Static Data with clinical branding
  const recoveryTrendData = [
    { month: 'Jan', Shoulder: 45, Knee: 30, Hip: 55 },
    { month: 'Feb', Shoulder: 50, Knee: 35, Hip: 58 },
    { month: 'Mar', Shoulder: 58, Knee: 48, Hip: 62 },
    { month: 'Apr', Shoulder: 65, Knee: 55, Hip: 70 },
    { month: 'May', Shoulder: 72, Knee: 68, Hip: 78 },
    { month: 'Jun', Shoulder: 80, Knee: 75, Hip: 82 },
  ];

  const weeklySessionsData = [
    { day: 'Mon', sessions: 8 },
    { day: 'Tue', sessions: 12 },
    { day: 'Wed', sessions: 10 },
    { day: 'Thu', sessions: 15 },
    { day: 'Fri', sessions: 14 },
    { day: 'Sat', sessions: 5 },
  ];

  const upcomingSessions = [
    { time: '09:00 AM', name: 'Sarah Jenkins', joint: 'Shoulder (Right)', type: 'Clinical Session' },
    { time: '10:30 AM', name: 'Marcus Vance', joint: 'Elbow (Right)', type: 'Progress Assessment' },
    { time: '01:00 PM', name: 'Robert Chen', joint: 'Knee (Left)', type: 'Range of Motion Test' },
    { time: '03:00 PM', name: 'Elena Rostova', joint: 'Hip (Left)', type: 'Joint Calibration' },
  ];

  const handlePatientNavigate = (patientId: string) => {
    const pat = patients.find((p) => p.id === patientId);
    if (pat) {
      setSelectedPatient(pat);
      setCurrentRoute('patients');
    }
  };

  return (
    <div className="space-y-8" id="dashboard-root">
      {/* Clinician Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-6 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Clinical Dashboard</h2>
          <p className="text-xs text-slate-500 mt-1">
            Rehabilitation Monitoring Node • Operational efficiency and patient sensor integration are fully synchronized.
          </p>
        </div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-750 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-150 shrink-0 self-start md:self-auto">
          <ShieldCheck className="w-4 h-4" />
          <span>Clinical Data Encryption Secured (SSL/IoT)</span>
        </div>
      </div>

      {/* Vital Clinical Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" id="dashboard-metrics-grid">
        {/* Metric 1 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Total Patients</p>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">{patients.length}</h3>
            <p className="text-[10px] text-emerald-650 font-semibold mt-1">
              {activePatients.length} active rehabilitations
            </p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Sessions Today</p>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">8</h3>
            <p className="text-[10px] text-blue-600 font-semibold mt-1">4 sessions remaining</p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Active Sensors</p>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">{connectedCount} Online</h3>
            <p className="text-[10px] text-emerald-650 font-semibold mt-1">
              BLE Telemetry Handshake Ok
            </p>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Average Recovery</p>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">{avgProgress}%</h3>
            <p className="text-[10px] text-amber-650 font-semibold flex items-center mt-1">
              <TrendingUp className="w-3.5 h-3.5 mr-1" />
              +2.4% vs last week
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-charts-grid">
        {/* Recovery Trend Graph */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 flex flex-col h-[340px]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">Clinical Recovery Vectors (%)</h3>
              <p className="text-[10px] text-slate-400">Average joint range extension percentage by department</p>
            </div>
            <div className="flex items-center space-x-4 text-[10px] font-semibold text-slate-500 font-mono">
              <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-blue-500 mr-1.5"></span>Shoulder</span>
              <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-sky-400 mr-1.5"></span>Knee</span>
              <span className="flex items-center"><span className="h-2 w-2 rounded-full bg-emerald-400 mr-1.5"></span>Hip</span>
            </div>
          </div>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={recoveryTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorShoulder" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorKnee" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" stroke="#94A3B8" tickLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="Shoulder" stroke="#2563EB" strokeWidth={2} fillOpacity={1} fill="url(#colorShoulder)" />
                <Area type="monotone" dataKey="Knee" stroke="#0EA5E9" strokeWidth={2} fillOpacity={1} fill="url(#colorKnee)" />
                <Area type="monotone" dataKey="Hip" stroke="#10B981" strokeWidth={1.5} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Patient Sessions Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col h-[340px]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">Therapy Volume / Day</h3>
            <p className="text-[10px] text-slate-400">Total clinical sensor-monitored rehabilitation sets</p>
          </div>
          <div className="flex-1 w-full text-xs mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySessionsData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="day" stroke="#94A3B8" tickLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '12px' }}
                  cursor={{ fill: '#F8FAFC' }}
                />
                <Bar dataKey="sessions" radius={[6, 6, 0, 0]}>
                  {weeklySessionsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 4 ? '#2563EB' : '#94A3B8'} fillOpacity={0.65} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Primary Row: Patients List & Upcoming Schedules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-bottom-grid">
        {/* Patient Activity Table */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">Monitored Patients</h3>
              <p className="text-[10px] text-slate-400">Real-time rehabilitation metrics and physical progress</p>
            </div>
            <button
              onClick={() => setCurrentRoute('patients')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 font-medium">Patient</th>
                  <th className="py-2.5 font-medium">Affected Joint</th>
                  <th className="py-2.5 font-medium">Rehab Vector</th>
                  <th className="py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {patients.slice(0, 4).map((p) => (
                  <tr key={p.id} className="text-xs group hover:bg-slate-50/30 transition-all">
                    <td className="py-3 pr-2">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs uppercase shadow-inner shrink-0">
                          {p.name.substring(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-700 truncate">{p.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{p.id} • {p.age}y {p.gender}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-slate-600 font-medium whitespace-nowrap">{p.affectedJoint}</td>
                    <td className="py-3 w-40">
                      <div className="flex items-center space-x-2">
                        <div className="w-24 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              p.progress > 80 ? 'bg-emerald-500' : p.progress > 50 ? 'bg-blue-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${p.progress}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] font-bold text-slate-500">{p.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handlePatientNavigate(p.id)}
                        className="p-1 px-2.5 border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/50 rounded-lg transition-all"
                      >
                        Clinical File
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Schedules */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-slate-900 tracking-tight pb-4 border-b border-slate-100 mb-4">
            Today's Schedule
          </h3>
          <div className="space-y-4 flex-1">
            {upcomingSessions.map((session, index) => (
              <div key={index} className="flex items-start space-x-3 p-2 hover:bg-slate-50/50 rounded-xl transition-all">
                <div className="p-2 bg-slate-100 rounded-xl text-slate-500 shrink-0 mt-0.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-blue-600 font-bold">{session.time}</span>
                    <span className="text-[9px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{session.type}</span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-700 mt-1 truncate">{session.name}</h4>
                  <p className="text-[10px] text-slate-400 truncate">Joint focus: {session.joint}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
