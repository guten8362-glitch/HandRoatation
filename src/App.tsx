/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './pages/Dashboard';
import { Patients } from './pages/Patients';
import { Assessment } from './pages/Assessment';
import { LiveSession } from './pages/LiveSession';
import { ExerciseLibrary } from './pages/ExerciseLibrary';
import { Reports } from './pages/Reports';
import { Devices } from './pages/Devices';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';

const AppContent: React.FC = () => {
  const { currentRoute } = useApp();

  // Dynamic route dispatcher
  const renderActivePage = () => {
    switch (currentRoute) {
      case 'dashboard':
        return <Dashboard />;
      case 'patients':
        return <Patients />;
      case 'assessment':
        return <Assessment />;
      case 'live-session':
        return <LiveSession />;
      case 'exercise-library':
        return <ExerciseLibrary />;
      case 'reports':
        return <Reports />;
      case 'devices':
        return <Devices />;
      case 'analytics':
        return <Analytics />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-slate-800 font-sans overflow-hidden" id="app-workspace">
      {/* Permanent Sidebar Left */}
      <Sidebar />

      {/* Main Container Right */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden" id="main-panel">
        {/* Top Sticky Header */}
        <Header />

        {/* Dynamic Workspace */}
        <main className="flex-1 overflow-y-auto p-6 focus:outline-none print:p-0 print:bg-white" id="workspace-viewport">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
