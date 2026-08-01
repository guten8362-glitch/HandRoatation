import React, { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { ClinicalApiService } from '../services/ClinicalApiService';
import { Patient } from '../types';
import { Search, UserPlus, FileText, ChevronRight, Filter } from 'lucide-react';
import { motion } from 'motion/react';

export const PatientsList: React.FC = () => {
  const { setCurrentRoute, setSelectedPatientId } = useApp();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const data = await ClinicalApiService.getPatients();
      setPatients(data);
    } catch (err) {
      console.error('Failed to fetch patients', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(p => 
    p.full_name.toLowerCase().includes(search.toLowerCase()) || 
    (p.primary_diagnosis && p.primary_diagnosis.toLowerCase().includes(search.toLowerCase()))
  );

  const handlePatientClick = (id: string) => {
    setSelectedPatientId(id);
    setCurrentRoute('patient-profile');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Patient Directory</h2>
          <p className="text-sm font-medium text-slate-500 mt-1">Manage and review all registered clinical patients.</p>
        </div>
        
        <button 
          onClick={() => setCurrentRoute('patient-registration')}
          className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20"
        >
          <UserPlus className="w-5 h-5" />
          <span>New Patient</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
        {/* Toolbar */}
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row gap-4 bg-slate-50">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search by name, diagnosis..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>
          <button className="flex items-center justify-center space-x-2 bg-white border border-slate-200 px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors">
            <Filter className="w-5 h-5" />
            <span>Filters</span>
          </button>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="h-full flex items-center justify-center text-slate-400 font-bold">Loading Patients...</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400 font-black sticky top-0">
                  <th className="p-6 font-bold">Patient</th>
                  <th className="p-6 font-bold">MRN</th>
                  <th className="p-6 font-bold">Diagnosis</th>
                  <th className="p-6 font-bold">Doctor</th>
                  <th className="p-6 font-bold">Registered</th>
                  <th className="p-6 font-bold"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredPatients.map((p) => (
                  <tr 
                    key={p.id} 
                    onClick={() => handlePatientClick(p.id)}
                    className="hover:bg-blue-50/50 transition-colors cursor-pointer group"
                  >
                    <td className="p-6">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-black">
                          {p.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{p.full_name}</p>
                          <p className="text-xs text-slate-500 font-medium">{p.age} yrs • {p.gender}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-6 text-sm font-mono text-slate-500">{p.mrn || '--'}</td>
                    <td className="p-6">
                      <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-xs font-bold">
                        {p.primary_diagnosis}
                      </span>
                    </td>
                    <td className="p-6 text-sm font-bold text-slate-600">{p.referring_doctor}</td>
                    <td className="p-6 text-sm text-slate-500 font-medium">{p.assessment_date}</td>
                    <td className="p-6 text-right">
                      <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 transition-colors inline" />
                    </td>
                  </tr>
                ))}
                {filteredPatients.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-slate-400 font-medium">
                      No patients found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </motion.div>
  );
};
