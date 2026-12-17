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
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../../data/aquacultureConfig';
import type {
  ManualParameterKey,
  ParameterKey,
  Pond,
  SensorParameterKey,
} from '../../types/aquaguard';

type DateRangeFilter = '24h' | '7d' | '30d';

interface CombinedPondGraphProps {
  pond: Pond;
}

export const CombinedPondGraph: React.FC<CombinedPondGraphProps> = ({ pond }) => {
  const [selectedParams, setSelectedParams] = useState<ParameterKey[]>(['do', 'temperature', 'ph']);
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('24h');

  const toggleParameter = (key: ParameterKey) => {
    setSelectedParams((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const uniqueUnits = useMemo(() => {
    const units = new Set(selectedParams.map((k) => pond.ranges[k].unit));
    return Array.from(units);
  }, [selectedParams, pond.ranges]);

  const useNormalizedScale = uniqueUnits.length > 1;

  const combinedChartData = useMemo(() => {
    const nowMs = Date.now();
    const cutoffMs =
      dateFilter === '24h'
        ? nowMs - 24 * 3600000
        : dateFilter === '7d'
          ? nowMs - 7 * 86400000
          : nowMs - 30 * 86400000;

    const filteredSensors = pond.sensorHistory.filter(
      (s) => new Date(s.timestamp).getTime() >= cutoffMs
    );

    const sortedManuals = [...pond.manualTests].sort(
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
  }, [pond.sensorHistory, pond.manualTests, selectedParams, dateFilter, useNormalizedScale]);

  return (
    <div className="p-5 bg-white border border-slate-200 rounded-lg space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#102A43]">
            Combined Water Quality Graph — {pond.name}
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

      {/* Multi-parameter toggle buttons */}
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
                              : `${Number(rawVal).toFixed(meta.decimals)} ${pond.ranges[key].unit}`}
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
                  name={`${meta.shortLabel} (${pond.ranges[key].unit})`}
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
    </div>
  );
};
