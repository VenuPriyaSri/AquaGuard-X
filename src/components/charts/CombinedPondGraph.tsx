import React, { useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../../data/aquacultureConfig';
import {
  evaluateParameterValue,
  formatSafeRange,
  getLatestManualTest,
} from '../../services/pondHealthEngine';
import type {
  ManualParameterKey,
  ParameterKey,
  Pond,
  SensorParameterKey,
} from '../../types/aquaguard';

type DateRangeFilter = '24h' | '7d' | '30d';

interface CombinedPondGraphProps {
  pond: Pond;
  showPondName?: boolean;
}

export const CombinedPondGraph: React.FC<CombinedPondGraphProps> = ({
  pond,
  showPondName = true,
}) => {
  const [selectedParams, setSelectedParams] = useState<ParameterKey[]>(['do', 'temperature', 'ph']);
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('24h');
  const gradientPrefix = useId().replace(/:/g, '');

  const toggleParameter = (key: ParameterKey) => {
    setSelectedParams((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const focusSingleParameter = (key: ParameterKey) => {
    setSelectedParams([key]);
  };

  const resetToKeyMetrics = () => {
    setSelectedParams(['do', 'temperature', 'ph']);
  };

  const latestManual = useMemo(() => getLatestManualTest(pond), [pond]);

  const getCurrentRawValue = (key: ParameterKey): number | null => {
    const meta = PARAMETER_METADATA[key];
    if (meta.source === 'Sensor') {
      return pond.currentSensor[key as SensorParameterKey];
    }
    return latestManual ? latestManual[key as ManualParameterKey] : null;
  };

  const uniqueUnits = useMemo(() => {
    const units = new Set(selectedParams.map((k) => pond.ranges[k].unit));
    return Array.from(units);
  }, [selectedParams, pond.ranges]);

  const useNormalizedScale = uniqueUnits.length > 1;
  const singleParamKey = selectedParams.length === 1 ? selectedParams[0] : null;
  const singleParamMeta = singleParamKey ? PARAMETER_METADATA[singleParamKey] : null;
  const singleParamRange = singleParamKey ? pond.ranges[singleParamKey] : null;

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
          : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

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

  const isKeyPreset =
    selectedParams.length === 3 &&
    selectedParams.includes('do') &&
    selectedParams.includes('temperature') &&
    selectedParams.includes('ph');

  return (
    <div className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3 sm:space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-[#102A43] truncate">
              {showPondName
                ? `Water Quality Trends — ${pond.name}`
                : 'Combined Water Quality Graph'}
            </h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
              {useNormalizedScale ? 'Compare View (%)' : `Exact (${uniqueUnits[0]})`}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500 leading-snug">
            {singleParamKey && singleParamMeta && singleParamRange
              ? `Showing ${singleParamMeta.label} in ${singleParamRange.unit}. Green shaded band = safe range (${formatSafeRange(singleParamKey, singleParamRange)}).`
              : useNormalizedScale
                ? 'Comparing multiple metrics together on a relative scale. Tap "Focus DO" or select 1 metric to see exact safe bands.'
                : `Showing exact values in ${uniqueUnits[0]}. Tap any point on the chart to inspect readings.`}
          </p>
        </div>

        {/* Timeframe + Quick Preset Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 sm:p-1 rounded-lg">
            {(
              [
                { id: '24h', shortLabel: '24H', label: '24 Hours' },
                { id: '7d', shortLabel: '7D', label: '7 Days' },
                { id: '30d', shortLabel: '30D', label: '30 Days' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateFilter(opt.id)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap ${
                  dateFilter === opt.id
                    ? 'bg-[#102A43] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#102A43]'
                }`}
              >
                <span className="sm:hidden">{opt.shortLabel}</span>
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            ))}
          </div>

          {singleParamKey !== 'do' ? (
            <button
              type="button"
              onClick={() => focusSingleParameter('do')}
              className="px-2.5 py-1 sm:py-1.5 rounded-lg border border-teal-200 bg-teal-50 text-[11px] sm:text-xs font-semibold text-[#0D9488] hover:bg-teal-100 transition-colors whitespace-nowrap"
            >
              Focus DO
            </button>
          ) : (
            !isKeyPreset && (
              <button
                type="button"
                onClick={resetToKeyMetrics}
                className="px-2.5 py-1 sm:py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] sm:text-xs font-semibold text-[#102A43] hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Compare Key 3
              </button>
            )
          )}
        </div>
      </div>

      {/* Multi-parameter Toggle Pills with live current values */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {PARAMETER_ORDER.map((key) => {
          const meta = PARAMETER_METADATA[key];
          const active = selectedParams.includes(key);
          const currentVal = getCurrentRawValue(key);

          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleParameter(key)}
              aria-pressed={active}
              className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                active
                  ? 'bg-[#102A43] text-white border-[#102A43] shadow-xs'
                  : 'bg-slate-50/80 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-[#102A43]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/30"
                style={{ backgroundColor: meta.chartColor }}
              />
              <span>{meta.shortLabel}</span>
              {active && currentVal !== null && (
                <span className="font-mono-num text-[10px] sm:text-[11px] text-slate-300 pl-0.5">
                  {currentVal.toFixed(meta.decimals)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Chart Plot */}
      <div className="h-56 sm:h-80 w-full pt-1">
        {combinedChartData.length === 0 ? (
          <div className="h-full flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-lg text-xs sm:text-sm text-slate-500 px-4 text-center">
            No sensor readings available for this timeframe.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={combinedChartData}
              margin={{ top: 8, right: 8, left: -8, bottom: 2 }}
            >
              <defs>
                {selectedParams.map((key) => {
                  const meta = PARAMETER_METADATA[key];
                  const topOpacity = selectedParams.length === 1 ? 0.24 : 0.12;
                  return (
                    <linearGradient
                      key={key}
                      id={`${gradientPrefix}-${key}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor={meta.chartColor} stopOpacity={topOpacity} />
                      <stop offset="95%" stopColor={meta.chartColor} stopOpacity={0.0} />
                    </linearGradient>
                  );
                })}
              </defs>

              <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="3 3" />

              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 10, fill: '#64748B' }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
                minTickGap={34}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                width={42}
                domain={useNormalizedScale ? [0, 100] : ['auto', 'auto']}
                tickFormatter={(v) => (useNormalizedScale ? `${v}%` : String(v))}
              />

              {/* Highlight Safe Band when viewing a single parameter */}
              {singleParamKey && singleParamRange && (
                <>
                  <ReferenceArea
                    y1={singleParamRange.min}
                    y2={singleParamRange.max}
                    fill="#16A34A"
                    fillOpacity={0.07}
                  />
                  <ReferenceLine
                    y={singleParamRange.max}
                    stroke="#16A34A"
                    strokeOpacity={0.5}
                    strokeDasharray="4 4"
                  />
                  {singleParamRange.min > 0 && (
                    <ReferenceLine
                      y={singleParamRange.min}
                      stroke="#16A34A"
                      strokeOpacity={0.5}
                      strokeDasharray="4 4"
                    />
                  )}
                </>
              )}

              <Tooltip
                cursor={{ stroke: '#94A3B8', strokeWidth: 1, strokeDasharray: '4 4' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as Record<string, string | number | null>;
                  return (
                    <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg p-2.5 sm:p-3 shadow-md text-[11px] sm:text-xs space-y-1.5 min-w-[195px]">
                      <div className="font-semibold text-[#102A43] pb-1 border-b border-slate-100 tabular-nums">
                        {row.fullTime}
                      </div>
                      {selectedParams.map((key) => {
                        const meta = PARAMETER_METADATA[key];
                        const rawVal = row[`raw_${key}`];
                        const numericVal =
                          rawVal === null || rawVal === undefined ? null : Number(rawVal);
                        const status = evaluateParameterValue(key, numericVal, pond.ranges[key]);
                        const statusPillClass =
                          status === 'Critical'
                            ? 'bg-red-50 text-[#DC2626]'
                            : status === 'Warning'
                              ? 'bg-amber-50 text-[#D97706]'
                              : status === 'Normal'
                                ? 'bg-emerald-50 text-[#16A34A]'
                                : 'bg-slate-100 text-slate-500';

                        return (
                          <div key={key} className="flex items-center justify-between gap-2.5">
                            <span className="flex items-center gap-1.5 text-slate-600">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: meta.chartColor }}
                              />
                              {meta.shortLabel}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-num font-semibold text-[#102A43]">
                                {numericVal === null
                                  ? 'No test'
                                  : `${numericVal.toFixed(meta.decimals)} ${pond.ranges[key].unit}`}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${statusPillClass}`}
                              >
                                {status === 'Testing Required' ? 'Test' : status}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                }}
              />

              {selectedParams.map((key) => {
                const meta = PARAMETER_METADATA[key];
                return (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    name={`${meta.shortLabel} (${pond.ranges[key].unit})`}
                    stroke={meta.chartColor}
                    strokeWidth={2.2}
                    fill={`url(#${gradientPrefix}-${key})`}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 2, stroke: '#FFFFFF', fill: meta.chartColor }}
                    connectNulls
                    isAnimationActive={false}
                  />
                );
              })}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Compact Legend Footer */}
      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {selectedParams.map((key) => {
            const meta = PARAMETER_METADATA[key];
            return (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-1 rounded-full shrink-0"
                  style={{ backgroundColor: meta.chartColor }}
                />
                <span className="font-medium text-slate-700">{meta.shortLabel}</span>
                <span className="text-slate-400">({pond.ranges[key].unit})</span>
              </span>
            );
          })}
        </div>
        {singleParamKey && (
          <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-medium">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A]/15 border border-[#16A34A]/40 inline-block" />
            Safe Range Band
          </span>
        )}
      </div>
    </div>
  );
};
