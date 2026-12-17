import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PARAMETER_METADATA, SENSOR_PARAMETER_KEYS } from '../data/aquacultureConfig';
import { useAquaGuard } from '../context/AquaGuardContext';
import { evaluateParameterValue } from '../services/pondHealthEngine';
import type { SensorParameterKey } from '../types/aquaguard';
import { StatusLabel } from '../components/common/StatusLabel';

export const SensorMonitoringPage: React.FC = () => {
  const { state, selectedPond, setSelectedPondId, toggleSensorConnection } = useAquaGuard();
  const [chartParam, setChartParam] = useState<SensorParameterKey>('do');

  const lastCommTime = new Date(selectedPond.lastCommunication).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const lastCommDate = new Date(selectedPond.lastCommunication).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const chartData = useMemo(() => {
    const recent = selectedPond.sensorHistory.slice(-24);
    return recent.map((pt) => {
      const dt = new Date(pt.timestamp);
      return {
        time: dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        value: pt[chartParam],
      };
    });
  }, [selectedPond.sensorHistory, chartParam]);

  const activeMeta = PARAMETER_METADATA[chartParam];

  return (
    <div className="space-y-6">
      {/* Header & Pond Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-[#102A43] tracking-tight">Sensor Monitoring</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live telemetry stream for connected pond probes (simulated readings until IoT hardware is linked).
          </p>
        </div>

        <div className="w-full md:w-72">
          <label
            htmlFor="sensor-pond-select"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Select Pond
          </label>
          <select
            id="sensor-pond-select"
            value={selectedPond.id}
            onChange={(e) => setSelectedPondId(e.target.value)}
            className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-medium text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          >
            {state.ponds.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sensor Node Metadata Strip */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 text-sm">
          <div>
            <div className="text-xs text-slate-500">Sensor Node ID</div>
            <div className="mt-0.5 font-mono-num font-semibold text-[#102A43]">
              {selectedPond.sensorNodeId}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Connection Status</div>
            <div
              className={`mt-0.5 font-semibold ${
                selectedPond.sensorConnected ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }`}
            >
              {selectedPond.sensorConnected ? 'Connected' : 'Disconnected'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Last Communication</div>
            <div className="mt-0.5 font-mono-num font-medium text-[#102A43]">
              {lastCommDate} · {lastCommTime}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleSensorConnection(selectedPond.id)}
          className="px-4 py-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#102A43] hover:bg-slate-100 transition-colors whitespace-nowrap self-start sm:self-center"
        >
          {selectedPond.sensorConnected ? 'Disconnect Node' : 'Reconnect Node'}
        </button>
      </div>

      {/* Five Live Sensor Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SENSOR_PARAMETER_KEYS.map((key) => {
          const meta = PARAMETER_METADATA[key];
          const val = selectedPond.currentSensor[key];
          const range = selectedPond.ranges[key];
          const status = evaluateParameterValue(key, val, range);
          const updatedTime = new Date(selectedPond.currentSensor.timestamp).toLocaleTimeString(
            'en-GB',
            { hour: '2-digit', minute: '2-digit', second: '2-digit' }
          );

          return (
            <div
              key={key}
              className="p-5 bg-white border border-slate-200 rounded-lg flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#102A43]">{meta.sensorName}</div>
                  <div className="text-xs text-slate-500">{meta.label}</div>
                </div>
                <StatusLabel status={status} compact />
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#102A43] font-mono-num">
                  {val.toFixed(meta.decimals)}
                </span>
                <span className="text-sm font-medium text-slate-500">{range.unit}</span>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                <span>Last updated</span>
                <span className="font-mono-num">{updatedTime}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sensor History Graph */}
      <div className="p-5 bg-white border border-slate-200 rounded-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#102A43]">Recent Sensor History</h2>
            <p className="text-xs text-slate-500">
              {selectedPond.name} · {activeMeta.sensorName} ({activeMeta.unit})
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-md">
            {SENSOR_PARAMETER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setChartParam(key)}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                  chartParam === key
                    ? 'bg-[#102A43] text-white'
                    : 'text-slate-600 hover:text-[#102A43]'
                }`}
              >
                {PARAMETER_METADATA[key].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#64748B' }}
                stroke="#CBD5E1"
                minTickGap={24}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                stroke="#CBD5E1"
                width={48}
                domain={['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
                formatter={(value) => [
                  `${value ?? ''} ${activeMeta.unit}`,
                  activeMeta.sensorName || activeMeta.label,
                ]}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={activeMeta.chartColor}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
