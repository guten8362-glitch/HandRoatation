/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { DeviceConfig } from '../types';
import {
  Cpu,
  Wifi,
  Battery,
  ShieldCheck,
  RefreshCw,
  Plus,
  Play,
  CheckCircle,
  HelpCircle,
  Radio,
  WifiOff,
} from 'lucide-react';

export const Devices: React.FC = () => {
  const { devices, setDevices, calibrateSensors, isCalibrating } = useApp();
  const [showPairDialog, setShowPairDialog] = useState(false);
  const [pairStep, setPairStep] = useState<number>(1);
  const [discoveredDevices, setDiscoveredDevices] = useState<any[]>([]);
  const [pairingDeviceName, setPairingDeviceName] = useState('');

  const runBleScan = () => {
    setPairStep(1);
    setShowPairDialog(true);
    // Simulate finding Bluetooth Low Energy peripherals
    setTimeout(() => {
      setDiscoveredDevices([
        { name: 'ESP32-Knee-A', mac: '4E:82:11:C5:12:DF', rssi: -52, type: 'Joint Tracker' },
        { name: 'ESP32-Ankle-A', mac: '5F:93:22:D6:23:AA', rssi: -68, type: 'Foot Tracker' },
      ]);
      setPairStep(2);
    }, 2000);
  };

  const handleConnectBle = (device: any) => {
    setPairingDeviceName(device.name);
    setPairStep(3);

    // Simulate clinical handshake
    setTimeout(() => {
      setPairStep(4);
    }, 2500);
  };

  const finalizePairing = () => {
    // Add the paired device globally
    const newDevice: DeviceConfig = {
      id: `ESP-00${devices.length + 1}`,
      name: pairingDeviceName,
      macAddress: '4E:82:11:C5:12:DF',
      battery: 100,
      signal: 98,
      status: 'Connected',
      sensorHealth: 'Healthy',
      firmwareVersion: 'v2.4.2',
      lastSync: 'Just Now',
      calibrationOffset: 0.0,
    };

    setDevices((prev) => [...prev, newDevice]);
    setShowPairDialog(false);
    setPairStep(1);
  };

  return (
    <div className="space-y-6 animate-fade-in" id="devices-root">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-slate-200 rounded-2xl p-5 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">IoT Sensor Management</h2>
          <p className="text-xs text-slate-500 mt-1">
            Configure wearable clinical hardware, audit BLE signal vectors, and review self-test calibration margins.
          </p>
        </div>

        <button
          onClick={runBleScan}
          className="flex items-center justify-center space-x-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 py-2.5 px-4 rounded-lg shadow-md shadow-blue-500/10 transition-all cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Pair Wearable BLE</span>
        </button>
      </div>

      {/* Simulated Pairing Modal Dialogue */}
      {showPairDialog && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-md w-full space-y-6 animate-fade-in">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">BLE Telemetry Setup</h3>
              <button
                onClick={() => setShowPairDialog(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 bg-slate-50 p-1 px-2.5 rounded-lg"
              >
                Cancel
              </button>
            </div>

            {/* Step 1: Scanning spectrum */}
            {pairStep === 1 && (
              <div className="text-center py-8 space-y-4">
                <RefreshCw className="w-10 h-10 text-blue-600 animate-spin mx-auto" />
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Scanning Kinematic Spectrum...</h4>
                  <p className="text-[10px] text-slate-400 mt-1">Locating active ESP32 wearable sensor beacons over BLE 5.0</p>
                </div>
              </div>
            )}

            {/* Step 2: Discovered peripherals */}
            {pairStep === 2 && (
              <div className="space-y-4">
                <h4 className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Peripherals Located</h4>
                <div className="space-y-2.5">
                  {discoveredDevices.map((d, index) => (
                    <div
                      key={index}
                      className="p-3 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 rounded-lg flex items-center justify-between transition-all"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-700">{d.name}</p>
                        <p className="text-[9px] text-slate-400 font-mono">{d.mac} • {d.type}</p>
                      </div>
                      <button
                        onClick={() => handleConnectBle(d)}
                        className="text-[10px] font-bold text-white bg-blue-600 hover:bg-blue-700 p-1.5 px-3 rounded-lg transition-all"
                      >
                        Connect
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Cryptographic handshake */}
            {pairStep === 3 && (
              <div className="text-center py-8 space-y-4">
                <Radio className="w-10 h-10 text-blue-500 animate-ping mx-auto" />
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Establishing Handshake...</h4>
                  <p className="text-[10px] text-slate-400 mt-1">Exchanging secure physical key tokens with {pairingDeviceName}</p>
                </div>
              </div>
            )}

            {/* Step 4: Finished/Paired */}
            {pairStep === 4 && (
              <div className="text-center py-6 space-y-4">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Telemetry Handshake Secured</h4>
                  <p className="text-[10px] text-slate-400 mt-1">{pairingDeviceName} connected successfully under clinical SSID.</p>
                </div>
                <button
                  onClick={finalizePairing}
                  className="w-full text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 py-2.5 rounded-lg transition-all"
                >
                  Return to Panel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Devices Monitor */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.map((device) => {
          const isConnected = device.status === 'Connected';
          return (
            <div
              key={device.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-6 relative overflow-hidden"
            >
              <div className="space-y-4">
                {/* Header detail */}
                <div className="flex items-center justify-between">
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                    <span className="text-[10px] font-mono font-bold text-slate-400">{device.status}</span>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <h3 className="text-xs font-bold text-slate-900">{device.name}</h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">{device.macAddress}</p>
                </div>

                {/* Battery and Signal stats */}
                <div className="grid grid-cols-2 gap-4 text-xs font-medium">
                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg text-center">
                    <span className="text-[9px] text-slate-400 block font-semibold">BATTERY STATUS</span>
                    <span className="font-bold text-slate-700 font-mono mt-1 block">
                      {isConnected ? `${device.battery}%` : '0%'}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-lg text-center">
                    <span className="text-[9px] text-slate-400 block font-semibold">BLE RSSI</span>
                    <span className="font-bold text-slate-700 font-mono mt-1 block">
                      {isConnected ? `${device.signal} dBm` : 'Offline'}
                    </span>
                  </div>
                </div>

                {/* Extra internal hardware registers */}
                <div className="pt-2 border-t border-slate-200 space-y-1.5 text-[10px] font-medium text-slate-500 font-mono">
                  <div className="flex justify-between"><span>Sensor Alignment:</span><span className="text-slate-700">{device.sensorHealth}</span></div>
                  <div className="flex justify-between"><span>Calibration Offset:</span><span className="text-slate-700">{device.calibrationOffset}°</span></div>
                  <div className="flex justify-between"><span>Sensing Firmware:</span><span className="text-slate-700">{device.firmwareVersion}</span></div>
                </div>
              </div>

              {/* Action */}
              {isConnected && (
                <button
                  disabled={isCalibrating}
                  onClick={calibrateSensors}
                  className="w-full flex items-center justify-center space-x-1 text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 py-2.5 rounded-lg border border-blue-100 transition-all cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCalibrating && 'animate-spin'}`} />
                  <span>{isCalibrating ? 'ALIGNING INERTIALS...' : 'ZERO SENSOR OFFSET'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
