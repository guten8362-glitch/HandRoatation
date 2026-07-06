/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { Patient } from '../types';
import { PatientProfile } from './PatientProfile';
import {
  Search,
  Filter,
  UserPlus,
  ArrowUpDown,
  ChevronRight,
  MoreVertical,
  SlidersHorizontal,
} from 'lucide-react';

export const Patients: React.FC = () => {
  const { patients, selectedPatient, setSelectedPatient, setPatients } = useApp();
  const [profileViewActive, setProfileViewActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [jointFilter, setJointFilter] = useState<'All' | 'Shoulder' | 'Knee' | 'Elbow' | 'Hip'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Completed'>('All');
  const [sortBy, setSortBy] = useState<'name' | 'progress' | 'age'>('name');

  // Filter Patients List
  const filteredPatients = patients.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.diagnosis.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesJoint =
      jointFilter === 'All' || p.affectedJoint.toLowerCase().includes(jointFilter.toLowerCase());

    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;

    return matchesSearch && matchesJoint && matchesStatus;
  });

  // Sort Patients List
  const sortedPatients = [...filteredPatients].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'progress') return b.progress - a.progress;
    if (sortBy === 'age') return b.age - a.age;
    return 0;
  });

  const handleOpenProfile = (patient: Patient) => {
    setSelectedPatient(patient);
    setProfileViewActive(true);
  };

  const handleAddNewPatient = () => {
    const newId = `PT-${Math.floor(1000 + Math.random() * 9000)}`;
    const newPatient: Patient = {
      id: newId,
      name: 'James Cooper',
      age: 52,
      gender: 'Male',
      doctor: 'Dr. Raymond Carver',
      affectedJoint: 'Shoulder (Left)',
      lastVisit: new Date().toISOString().split('T')[0],
      progress: 5,
      status: 'Active',
      diagnosis: 'Frozen Shoulder / Capsular Adhesions',
      onsetDate: new Date().toISOString().split('T')[0],
      romHistory: [{ date: 'Today', angle: 45, targetAngle: 150, painLevel: 8 }],
      painHistory: [{ date: 'Today', score: 8 }],
      sessions: [],
      assignedExercises: [
        {
          id: 'EX-SHO-FLEX',
          name: 'Shoulder Flexion',
          joint: 'Shoulder Joint',
          targetAngle: 150,
          repsTarget: 10,
          instructions: ['Raise arm slowly straight forward and upward.', 'Hold elevation for 2s.', 'Lower with complete control.'],
        },
      ],
    };

    setPatients((prev) => [newPatient, ...prev]);
    setSelectedPatient(newPatient);
    setProfileViewActive(true);
  };

  if (profileViewActive) {
    return <PatientProfile patient={selectedPatient} onBack={() => setProfileViewActive(false)} />;
  }

  return (
    <div className="space-y-8 animate-fade-in" id="patients-master-root">
      {/* Upper Title and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Patient Management</h2>
          <p className="text-xs text-slate-500 mt-1">
            Access clinic patient files, custom joint prescriptions, and wearable-monitored metrics.
          </p>
        </div>
        <button
          onClick={handleAddNewPatient}
          className="flex items-center justify-center space-x-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 p-2.5 px-4 rounded-xl shadow-md shadow-blue-500/20 transition-all self-start sm:self-auto"
          id="btn-add-patient"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register Patient</span>
        </button>
      </div>

      {/* Advanced Filtering Dock */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Query Field */}
          <div className="relative md:col-span-2">
            <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Filter by name, clinical ID, or diagnosis..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          {/* Sorter Selection */}
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
              <ArrowUpDown className="w-4 h-4" />
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all appearance-none"
            >
              <option value="name">Sort by Name</option>
              <option value="progress">Sort by Progress</option>
              <option value="age">Sort by Age</option>
            </select>
          </div>

          {/* Joint Categories Quick Filter */}
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <select
              value={jointFilter}
              onChange={(e) => setJointFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all appearance-none"
            >
              <option value="All">All Joints</option>
              <option value="Shoulder">Shoulder Focus</option>
              <option value="Knee">Knee Focus</option>
              <option value="Elbow">Elbow Focus</option>
              <option value="Hip">Hip Focus</option>
            </select>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-3 pt-2 border-t border-slate-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status:</span>
          {(['All', 'Active', 'Completed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${
                statusFilter === st
                  ? 'bg-blue-50 text-blue-600 border-blue-100'
                  : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Master Patients Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" id="patients-list-table-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                <th className="py-4 px-6 font-medium">Patient Details</th>
                <th className="py-4 px-4 font-medium">Target Joint</th>
                <th className="py-4 px-4 font-medium">Clinician Supervisor</th>
                <th className="py-4 px-4 font-medium">Rehabilitation Curve</th>
                <th className="py-4 px-4 font-medium">Status</th>
                <th className="py-4 px-6 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sortedPatients.map((p) => (
                <tr key={p.id} className="text-xs group hover:bg-slate-50/30 transition-all">
                  {/* Name and ID */}
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm uppercase shadow-inner shrink-0">
                        {p.name.substring(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{p.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          {p.id} • {p.age}y {p.gender}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Joint Focus */}
                  <td className="py-4 px-4 text-slate-600 font-semibold whitespace-nowrap">
                    {p.affectedJoint}
                  </td>

                  {/* Doctor Supervisor */}
                  <td className="py-4 px-4 text-slate-500 font-medium">
                    {p.doctor}
                  </td>

                  {/* Completion Vector */}
                  <td className="py-4 px-4 w-48">
                    <div className="flex items-center space-x-2">
                      <div className="w-32 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            p.progress > 80 ? 'bg-emerald-500' : p.progress > 50 ? 'bg-blue-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-bold text-slate-500">{p.progress}%</span>
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="py-4 px-4">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      p.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                        : 'bg-blue-50 text-blue-600 border-blue-100'
                    }`}>
                      {p.status}
                    </span>
                  </td>

                  {/* Action Link */}
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => handleOpenProfile(p)}
                      className="p-1 px-3 border border-slate-200 text-[10px] font-bold text-slate-600 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/50 rounded-xl transition-all"
                    >
                      Open File
                    </button>
                  </td>
                </tr>
              ))}

              {sortedPatients.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-medium">
                    No clinical patient records matched the specified filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
