import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface VisionPayload {
  feedback?: string;
  repCount?: number;
  lastRepMax?: number;
  lastRepPeak?: number;
  maximumAngle?: number;
  lastRepMin?: number;
  lastRepRom?: number;
  rom?: number;
  score?: string;
  currentAngle?: number;
  exerciseState?: string;
  activeSide?: string;
  [key: string]: any;
}

interface VisionContextType {
  isConnected: boolean;
  payload: VisionPayload | null;
  setExercise: (exerciseId: string) => void;
}

const VisionContext = createContext<VisionContextType | undefined>(undefined);

export const VisionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [payload, setPayload] = useState<VisionPayload | null>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);

  useEffect(() => {
    let socket: WebSocket;
    let reconnectTimer: NodeJS.Timeout;

    const connect = () => {
      socket = new WebSocket('ws://localhost:8000/ws');

      socket.onopen = () => {
        setIsConnected(true);
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setPayload(data);
        } catch (e) {
          console.error("Error parsing vision payload:", e);
        }
      };

      socket.onclose = () => {
        setIsConnected(false);
        reconnectTimer = setTimeout(connect, 2000);
      };

      socket.onerror = (error) => {
        console.error("Vision WebSocket error:", error);
      };

      setWs(socket);
    };

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      if (socket) {
        socket.close();
      }
    };
  }, []);

  const setExercise = async (exerciseId: string) => {
    try {
      await fetch('http://localhost:8000/set_exercise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exercise: exerciseId })
      });
    } catch (error) {
      console.error("Error setting exercise:", error);
    }
  };

  return (
    <VisionContext.Provider value={{ isConnected, payload, setExercise }}>
      {children}
    </VisionContext.Provider>
  );
};

export const useVision = () => {
  const context = useContext(VisionContext);
  if (context === undefined) {
    throw new Error('useVision must be used within a VisionProvider');
  }
  return context;
};
