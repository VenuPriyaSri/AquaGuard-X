import React, { useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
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
  const gradientId = useId().replace(/:/g, '');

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
    <div className="space-y-4 sm:space-y-6">
      {/* Header & Pond Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">Sensor Monitoring</h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
            Live telemetry stream for connected pond probes (simulated readings until IoT hardware is linked).
          </p>
        </div>

        <div className="w-full md:w-72">
          <label
            htmlFor="sensor-pond-select"
            className="block text-[11px] sm:text-xs font-medium text-slate-600 mb-1 sm:mb-1.5"
          >
            Select Pond
          </label>
          <select
            id="sensor-pond-select"
            value={selectedPond.id}
            onChange={(e) => setSelectedPondId(e.target.value)}
            className="w-full h-9 sm:h-10 px-2.5 sm:px-3 bg-white border border-slate-300 rounded-md text-xs sm:text-sm font-medium text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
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
      <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-8 text-xs sm:text-sm">
          <div>
            <div className="text-[11px] sm:text-xs text-slate-500">Sensor Node ID</div>
            <div className="mt-0.5 font-mono-num font-semibold text-[#102A43]">
              {selectedPond.sensorNodeId}
            </div>
          </div>
          <div>
            <div className="text-[11px] sm:text-xs text-slate-500">Connection Status</div>
            <div
              className={`mt-0.5 font-semibold ${
                selectedPond.sensorConnected ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }`}
            >
              {selectedPond.sensorConnected ? 'Connected' : 'Disconnected'}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-[11px] sm:text-xs text-slate-500">Last Communication</div>
            <div className="mt-0.5 font-mono-num font-medium text-[#102A43]">
              {lastCommDate} · {lastCommTime}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleSensorConnection(selectedPond.id)}
          className="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#102A43] hover:bg-slate-100 transition-colors whitespace-nowrap self-start sm:self-center"
        >
          {selectedPond.sensorConnected ? 'Disconnect Node' : 'Reconnect Node'}
        </button>
      </div>

      {/* Five Live Sensor Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
        {SENSOR_PARAMETER_KEYS.map((key, idx) => {
          const meta = PARAMETER_METADATA[key];
          const val = selectedPond.currentSensor[key];
          const range = selectedPond.ranges[key];
          const status = evaluateParameterValue(key, val, range);
          const updatedTime = new Date(selectedPond.currentSensor.timestamp).toLocaleTimeString(
            'en-GB',
            { hour: '2-digit', minute: '2-digit', second: '2-digit' }
          );
          const isLastOddMobile = idx === SENSOR_PARAMETER_KEYS.length - 1;

          return (
            <div
              key={key}
              className={`p-2.5 sm:p-5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between gap-2 sm:gap-4 ${
                isLastOddMobile ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-1.5 min-w-0">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-[#102A43] truncate">
                    {meta.sensorName}
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-500 truncate">{meta.label}</div>
                </div>
                <StatusLabel status={status} compact />
              </div>

              <div className="flex items-baseline gap-1 sm:gap-2">
                <span className="text-xl sm:text-3xl font-bold text-[#102A43] font-mono-num">
                  {val.toFixed(meta.decimals)}
                </span>
                <span className="text-[11px] sm:text-sm font-medium text-slate-500">{range.unit}</span>
              </div>

              <div className="pt-1.5 sm:pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] sm:text-xs text-slate-500 tabular-nums">
                <span>Updated</span>
                <span className="font-mono-num">{updatedTime}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sensor History Graph */}
      <div className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-3.5 sm:mb-5">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Recent Sensor History</h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              {selectedPond.name} · {activeMeta.sensorName} ({activeMeta.unit})
            </p>
          </div>

          <div className="flex flex-wrap gap-1 bg-slate-100 p-0.5 sm:p-1 rounded-lg self-start sm:self-auto">
            {SENSOR_PARAMETER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setChartParam(key)}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                  chartParam === key
                    ? 'bg-[#102A43] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#102A43]'
                }`}
              >
                {PARAMETER_METADATA[key].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="h-56 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 2 }}>
              <defs>
                <linearGradient id={`${gradientId}-sensor`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={activeMeta.chartColor} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={activeMeta.chartColor} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 10, fill: '#64748B' }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
                minTickGap={28}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                width={42}
                domain={['auto', 'auto']}
              />
              <Tooltip
                cursor={{ stroke: '#94A3B8', strokeWidth: 1, strokeDasharray: '4 4' }}
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.96)',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                }}
                formatter={(value) => [
                  `${value ?? ''} ${activeMeta.unit}`,
                  activeMeta.sensorName || activeMeta.label,
                ]}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={activeMeta.chartColor}
                strokeWidth={2.2}
                fill={`url(#${gradientId}-sensor)`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: '#FFFFFF', fill: activeMeta.chartColor }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
