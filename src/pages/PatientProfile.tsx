import React, { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { ClinicalApiService } from '../services/ClinicalApiService';
import { Patient, Session } from '../types';
import { ArrowLeft, FileText, Download, Activity, Target, Clock, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export const PatientProfile: React.FC = () => {
  const { setCurrentRoute, selectedPatientId } = useApp();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (selectedPatientId) {
      fetchPatient();
    }
  }, [selectedPatientId]);

  const fetchPatient = async () => {
    try {
      const data = await ClinicalApiService.getPatient(selectedPatientId!);
      setPatient(data);
    } catch (err) {
      console.error('Failed to fetch patient', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = (sessionId: string) => {
    const url = ClinicalApiService.getPDFUrl(sessionId);
    window.open(url, '_blank');
  };

  if (loading) return <div className="p-12 text-center text-slate-400 font-bold">Loading Patient Profile...</div>;
  if (!patient) return <div className="p-12 text-center text-rose-400 font-bold">Patient Not Found</div>;

  // Prepare chart data from sessions
  const sessions = patient.sessions || [];
  const chartData = sessions.slice().reverse().map(s => {
    const avgROM = s.assessments.reduce((acc, curr) => acc + curr.rom, 0) / (s.assessments.length || 1);
    const avgQual = s.assessments.reduce((acc, curr) => acc + curr.quality_score, 0) / (s.assessments.length || 1);
    return {
      date: s.date.split('T')[0],
      ROM: Math.round(avgROM),
      Quality: Math.round(avgQual)
    };
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto space-y-6"
    >
      <div className="flex items-center space-x-4 mb-6">
        <button 
          onClick={() => setCurrentRoute('patients-list')}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-slate-500" />
        </button>
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">{patient.full_name}</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">
            MRN: {patient.mrn || 'N/A'} • {patient.age}y • {patient.gender} • {patient.primary_diagnosis}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Demographics & Progress */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
             <div className="flex justify-between items-center mb-6">
               <h3 className="text-xl font-bold text-slate-900">Clinical Progress</h3>
             </div>
             <div className="h-[300px]">
               <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="date" stroke="#94A3B8" tickLine={false} />
                    <YAxis stroke="#94A3B8" tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="ROM" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="Quality" stroke="#3B82F6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
               </ResponsiveContainer>
             </div>
             <div className="flex items-center space-x-6 mt-4 justify-center text-xs font-bold uppercase tracking-wider text-slate-500">
               <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-emerald-500 mr-2"></span> Avg ROM</div>
               <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-blue-500 mr-2"></span> Avg Quality</div>
             </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
             <h3 className="text-xl font-bold text-slate-900 mb-6">Assessment History</h3>
             <div className="space-y-4">
               {sessions.length === 0 ? (
                 <p className="text-slate-500 font-medium text-center p-8 bg-slate-50 rounded-2xl">No assessments recorded yet.</p>
               ) : (
                 sessions.map(session => (
                   <div key={session.id} className="border border-slate-100 rounded-2xl p-6 hover:shadow-md transition-shadow">
                     <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-4 pb-4 border-b border-slate-50">
                       <div>
                         <h4 className="font-bold text-slate-900">{session.date.split('T')[0]}</h4>
                         <p className="text-xs text-slate-500 font-medium">Session Score: {session.overall_score}/100</p>
                       </div>
                       <button 
                         onClick={() => handleDownloadPDF(session.id)}
                         className="flex items-center justify-center space-x-2 bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2 rounded-xl text-sm font-bold transition-colors mt-4 sm:mt-0"
                       >
                         <Download className="w-4 h-4" />
                         <span>PDF Report</span>
                       </button>
                     </div>
                     <div className="space-y-2">
                       {session.assessments.map(a => (
                         <div key={a.id} className="flex justify-between items-center text-sm p-2 bg-slate-50 rounded-lg">
                           <span className="font-bold text-slate-700">{a.exercise_name}</span>
                           <div className="flex space-x-4 text-slate-500">
                             <span className="flex items-center"><Target className="w-4 h-4 mr-1"/> {a.rom}°</span>
                             <span className="flex items-center"><Activity className="w-4 h-4 mr-1"/> {a.quality_score}</span>
                           </div>
                         </div>
                       ))}
                     </div>
                   </div>
                 ))
               )}
             </div>
          </div>
        </div>

        {/* Right Col: Details */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Demographics</h3>
            <div className="space-y-4">
              <DetailRow label="Height" value={`${patient.height} cm`} />
              <DetailRow label="Weight" value={`${patient.weight} kg`} />
              <DetailRow label="Phone" value={patient.phone} />
              <DetailRow label="Email" value={patient.email || 'N/A'} />
              <DetailRow label="Doctor" value={patient.referring_doctor} />
            </div>
          </div>
          
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Clinical Notes</h3>
            <p className="text-slate-600 font-medium text-sm leading-relaxed whitespace-pre-wrap">
              {patient.notes || 'No initial notes provided.'}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const DetailRow = ({ label, value }: { label: string, value: string }) => (
  <div className="flex justify-between border-b border-slate-50 pb-2">
    <span className="text-sm text-slate-500 font-medium">{label}</span>
    <span className="text-sm font-bold text-slate-900">{value}</span>
  </div>
);
