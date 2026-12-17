import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../data/aquacultureConfig';
import { useAquaGuard } from '../context/AquaGuardContext';
import { evaluatePondHealth } from '../services/pondHealthEngine';
import type { ManualParameterKey, ParameterKey, SensorParameterKey } from '../types/aquaguard';
import { StatusLabel } from '../components/common/StatusLabel';

type DateRangeFilter = '24h' | '7d' | '30d';

export const PondHealthPage: React.FC = () => {
  const { state, selectedPond, setSelectedPondId } = useAquaGuard();
  const [selectedParams, setSelectedParams] = useState<ParameterKey[]>(['do', 'temperature', 'ph']);
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('24h');

  const health = useMemo(() => evaluatePondHealth(selectedPond), [selectedPond]);

  const toggleParameter = (key: ParameterKey) => {
    setSelectedParams((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev; // Keep at least one active
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  // Determine whether all selected params share the same unit
  const uniqueUnits = useMemo(() => {
    const units = new Set(selectedParams.map((k) => selectedPond.ranges[k].unit));
    return Array.from(units);
  }, [selectedParams, selectedPond.ranges]);

  const useNormalizedScale = uniqueUnits.length > 1;

  // Build unified time-series combining sensor history + latest applicable manual tests
  const combinedChartData = useMemo(() => {
    const nowMs = Date.now();
    const cutoffMs =
      dateFilter === '24h'
        ? nowMs - 24 * 3600000
        : dateFilter === '7d'
          ? nowMs - 7 * 86400000
          : nowMs - 30 * 86400000;

    const filteredSensors = selectedPond.sensorHistory.filter(
      (s) => new Date(s.timestamp).getTime() >= cutoffMs
    );

    const sortedManuals = [...selectedPond.manualTests].sort(
      (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
    );

    return filteredSensors.map((snap) => {
      const snapMs = new Date(snap.timestamp).getTime();
      const dt = new Date(snap.timestamp);
      const label =
        dateFilter === '24h'
          ? dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
          : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) +
            ' ' +
            dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

      // Find latest manual test submitted on or before this timestamp (or earliest available if historical)
      let applicableManual = null;
      for (const m of sortedManuals) {
        if (new Date(m.submittedAt).getTime() <= snapMs) {
          applicableManual = m;
        }
      }

      const row: Record<string, string | number | null> = {
        timeLabel: label,
        fullTime: dt.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      for (const key of selectedParams) {
        const meta = PARAMETER_METADATA[key];
        let rawVal: number | null = null;

        if (meta.source === 'Sensor') {
          rawVal = snap[key as SensorParameterKey];
        } else if (applicableManual) {
          rawVal = applicableManual[key as ManualParameterKey];
        }

        row[`raw_${key}`] = rawVal;

        if (rawVal === null) {
          row[key] = null;
        } else if (useNormalizedScale) {
          const span = meta.scaleMax - meta.scaleMin || 1;
          const pct = ((rawVal - meta.scaleMin) / span) * 100;
          row[key] = Number(Math.max(0, Math.min(100, pct)).toFixed(1));
        } else {
          row[key] = rawVal;
        }
      }

      return row;
    });
  }, [selectedPond.sensorHistory, selectedPond.manualTests, selectedParams, dateFilter, useNormalizedScale]);

  const scoreColorClass =
    health.status === 'Healthy'
      ? 'text-[#16A34A]'
      : health.status === 'Warning'
        ? 'text-[#D97706]'
        : 'text-[#DC2626]';

  return (
    <div className="space-y-6">
      {/* Page Header & Pond Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-[#102A43] tracking-tight">Pond Health</h1>
          <p className="mt-1 text-sm text-slate-600">
            Combined water quality analysis across live sensors and manual tests for {selectedPond.name}.
          </p>
        </div>

        <div className="w-full md:w-72">
          <label
            htmlFor="health-pond-select"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Selected Pond
          </label>
          <select
            id="health-pond-select"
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

      {/* Overall Pond Health Summary */}
      <section className="p-6 bg-white border border-slate-200 rounded-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-baseline gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500">Overall Pond Health Score</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className={`text-4xl font-bold font-mono-num ${scoreColorClass}`}>
                  {health.score}
                </span>
                <span className="text-base text-slate-400 font-mono-num">/ 100</span>
              </div>
            </div>

            <div className="pl-4 border-l border-slate-200">
              <div className="text-xs font-medium text-slate-500 mb-1">Condition</div>
              <StatusLabel status={health.status} />
            </div>
          </div>

          <div className="flex-1 max-w-2xl space-y-2">
            <p className="text-sm text-[#102A43] font-medium">{health.explanation}</p>
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-[#102A43]">Recommended Action:</span>{' '}
              {health.actionSummary}
            </p>
            {(health.hasMissingData || health.hasOutdatedData) && (
              <p className="text-xs font-medium text-[#D97706]">
                Data Completeness Notice:{' '}
                {health.hasMissingData && `Missing manual tests (${health.missingParameters.join(', ')}). `}
                {health.hasOutdatedData && `Outdated readings (${health.outdatedParameters.join(', ')}).`}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ONE Main Interactive Combined Graph */}
      <section className="p-5 bg-white border border-slate-200 rounded-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#102A43]">
              Combined Water Quality Graph
            </h2>
            <p className="text-xs text-slate-500">
              {useNormalizedScale
                ? 'Normalized 0–100% parameter scale active for comparing multiple measurement units. Hover to inspect exact values and units.'
                : `Measured in ${uniqueUnits[0]}. Hover to inspect exact values.`}
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md self-start">
            {(
              [
                { id: '24h', label: '24 Hours' },
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateFilter(opt.id)}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                  dateFilter === opt.id
                    ? 'bg-[#102A43] text-white'
                    : 'text-slate-600 hover:text-[#102A43]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Multi-parameter selector checkboxes */}
        <div className="flex flex-wrap gap-2">
          {PARAMETER_ORDER.map((key) => {
            const meta = PARAMETER_METADATA[key];
            const active = selectedParams.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleParameter(key)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-md border text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#102A43] text-white border-[#102A43]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: meta.chartColor }}
                />
                <span>{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="h-80 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={combinedChartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 11, fill: '#64748B' }}
                stroke="#CBD5E1"
                minTickGap={28}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                stroke="#CBD5E1"
                width={48}
                domain={useNormalizedScale ? [0, 100] : ['auto', 'auto']}
                tickFormatter={(v) => (useNormalizedScale ? `${v}%` : String(v))}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as Record<string, string | number | null>;
                  return (
                    <div className="bg-white border border-slate-200 rounded-md p-3 shadow-sm text-xs space-y-1.5">
                      <div className="font-semibold text-[#102A43] pb-1 border-b border-slate-100 tabular-nums">
                        {row.fullTime}
                      </div>
                      {selectedParams.map((key) => {
                        const meta = PARAMETER_METADATA[key];
                        const rawVal = row[`raw_${key}`];
                        return (
                          <div key={key} className="flex items-center justify-between gap-4">
                            <span className="flex items-center gap-1.5 text-slate-600">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: meta.chartColor }}
                              />
                              {meta.shortLabel}
                            </span>
                            <span className="font-mono-num font-semibold text-[#102A43]">
                              {rawVal === null || rawVal === undefined
                                ? 'Testing Required'
                                : `${Number(rawVal).toFixed(meta.decimals)} ${selectedPond.ranges[key].unit}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {selectedParams.map((key) => {
                const meta = PARAMETER_METADATA[key];
                return (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    name={`${meta.shortLabel} (${selectedPond.ranges[key].unit})`}
                    stroke={meta.chartColor}
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Parameter Status Table (All 9 Parameters) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-[#102A43]">All 9 Parameters Status</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-4 font-semibold">Parameter</th>
                <th className="py-3 px-4 font-semibold">Source</th>
                <th className="py-3 px-4 font-semibold text-right">Current Value</th>
                <th className="py-3 px-4 font-semibold">Configured Safe Range</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {health.parameters.map((param) => {
                const decimals = PARAMETER_METADATA[param.key].decimals;
                return (
                  <tr key={param.key} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-[#102A43]">{param.label}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{param.source}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#102A43]">
                      {param.value !== null
                        ? `${param.value.toFixed(decimals)} ${param.unit}`
                        : 'Testing Required'}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-slate-600">
                      {param.safeRangeText}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel status={param.status} compact />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">
                      {param.lastUpdatedText}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
