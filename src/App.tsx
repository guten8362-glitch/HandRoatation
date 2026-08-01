/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { VisionProvider } from './contexts/VisionContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './pages/Dashboard';
import { LiveSession } from './pages/LiveSession';
import { PatientsList } from './pages/PatientsList';
import { PatientRegistration } from './pages/PatientRegistration';
import { PatientProfile } from './pages/PatientProfile';
import { Reports } from './pages/Reports';

import { Analytics } from './pages/Analytics';

const AppContent: React.FC = () => {
  const { currentRoute } = useApp();

  // Dynamic route dispatcher
  const renderActivePage = () => {
    switch (currentRoute) {
      case 'dashboard':
        return <Dashboard />;
      case 'live-session':
        return <LiveSession />;
      case 'patients-list':
        return <PatientsList />;
      case 'patient-registration':
        return <PatientRegistration />;
      case 'patient-profile':
        return <PatientProfile />;
      case 'reports':
        return <Reports />;

      case 'analytics':
        return <Analytics />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-slate-800 font-sans overflow-hidden" id="app-workspace">
      {/* Sidebar Left - Hidden during Live Session to maximize screen space */}
      {currentRoute !== 'live-session' && <Sidebar />}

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

export const App: React.FC = () => {
  return (
    <VisionProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </VisionProvider>
  );
};

export default App;
