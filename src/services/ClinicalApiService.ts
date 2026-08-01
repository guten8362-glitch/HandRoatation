import { Patient, Session } from '../types';

const API_BASE_URL = 'http://localhost:8000/api/clinical';

export const ClinicalApiService = {
  // PATIENTS
  async getPatients(): Promise<Patient[]> {
    const res = await fetch(`${API_BASE_URL}/patients`);
    if (!res.ok) throw new Error('Failed to fetch patients');
    return res.json();
  },

  async getPatient(id: string): Promise<Patient> {
    const res = await fetch(`${API_BASE_URL}/patients/${id}`);
    if (!res.ok) throw new Error('Failed to fetch patient');
    return res.json();
  },

  async createPatient(data: Partial<Patient>): Promise<{ patient_id: string }> {
    const res = await fetch(`${API_BASE_URL}/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to create patient');
    return res.json();
  },

  // SESSIONS
  async createSession(data: Partial<Session>): Promise<{ session_id: string }> {
    const res = await fetch(`${API_BASE_URL}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to save session');
    return res.json();
  },

  async getSession(id: string): Promise<Session> {
    const res = await fetch(`${API_BASE_URL}/sessions/${id}`);
    if (!res.ok) throw new Error('Failed to fetch session');
    return res.json();
  },

  // EXPORTS
  getPDFUrl(sessionId: string): string {
    return `${API_BASE_URL}/export/pdf/${sessionId}`;
  }
};
