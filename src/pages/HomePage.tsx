import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  FlaskConical,
  MapPin,
  Maximize2,
  ShieldCheck,
  TrendingUp,
  User,
  Waves,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../data/aquacultureConfig';
import { useAquaGuard } from '../context/AquaGuardContext';
import { evaluatePondHealth, getLatestManualTest } from '../services/pondHealthEngine';
import { activeForecastingModel } from '../services/predictionEngine';
import type { ParameterKey, ParameterRange, ParameterStatus } from '../types/aquaguard';
import { CombinedPondGraph } from '../components/charts/CombinedPondGraph';

const PARAMETER_PLAIN_HINTS: Record<ParameterKey, string> = {
  do: 'Oxygen for shrimp',
  temperature: 'Water warmth',
  ph: 'Acidity balance',
  salinity: 'Salt level',
  turbidity: 'Water clarity',
  ammonia: 'Toxic waste',
  nitrite: 'Stress toxin',
  nitrate: 'Nutrient buildup',
  alkalinity: 'pH stability buffer',
};

function getRangeBarMetrics(
  key: ParameterKey,
  value: number | null,
  range: ParameterRange
): { safeLeftPct: number; safeWidthPct: number; markerPct: number | null } {
  const meta = PARAMETER_METADATA[key];
  const hasLowerBound = !['ammonia', 'nitrite', 'nitrate'].includes(key);
  const scaleMin = hasLowerBound ? meta.scaleMin : 0;
  const scaleMax = meta.scaleMax;
  const span = scaleMax - scaleMin || 1;

  const clampPct = (v: number) => Math.max(0, Math.min(100, ((v - scaleMin) / span) * 100));

  const safeStart = hasLowerBound ? clampPct(range.min) : 0;
  const safeEnd = clampPct(range.max);

  return {
    safeLeftPct: safeStart,
    safeWidthPct: Math.max(6, safeEnd - safeStart),
    markerPct: value === null ? null : clampPct(value),
  };
}

function getStatusPillStyle(status: ParameterStatus): string {
  switch (status) {
    case 'Normal':
      return 'bg-emerald-50 text-[#16A34A] border-emerald-200';
    case 'Warning':
      return 'bg-amber-50 text-[#D97706] border-amber-200';
    case 'Critical':
      return 'bg-red-50 text-[#DC2626] border-red-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export const HomePage: React.FC = () => {
  const { state, selectedPond, setSelectedPondId, setCurrentPage } = useAquaGuard();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const health = useMemo(() => evaluatePondHealth(selectedPond), [selectedPond]);
  const latestManual = useMemo(() => getLatestManualTest(selectedPond), [selectedPond]);
  const predictions = useMemo(
    () => activeForecastingModel.predictAllParameters(selectedPond),
    [selectedPond]
  );

  const pondStatuses = useMemo(
    () =>
      state.ponds.map((pond) => ({
        id: pond.id,
        name: pond.name,
        status: evaluatePondHealth(pond).status,
      })),
    [state.ponds]
  );

  const statusCounts = useMemo(() => {
    let normal = 0;
    let warning = 0;
    let critical = 0;
    let missing = 0;
    for (const p of health.parameters) {
      if (p.status === 'Normal') normal++;
      else if (p.status === 'Warning') warning++;
      else if (p.status === 'Critical') critical++;
      else missing++;
    }
    return { normal, warning, critical, missing };
  }, [health.parameters]);

  const pondAlerts = useMemo(() => {
    return state.alertHistory.filter((a) => a.pondId === selectedPond.id).slice(0, 5);
  }, [state.alertHistory, selectedPond.id]);

  const predictionHighlights = useMemo(() => {
    const risky = predictions.filter((p) => p.risk === 'High' || p.risk === 'Moderate');
    if (risky.length > 0) return risky;
    return predictions.filter((p) => p.currentValue !== null).slice(0, 3);
  }, [predictions]);

  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const isHealthy = health.status === 'Healthy';
  const isWarning = health.status === 'Warning';

  const scoreStrokeColor = isHealthy ? '#16A34A' : isWarning ? '#D97706' : '#DC2626';
  const scoreTextColor = isHealthy
    ? 'text-[#16A34A]'
    : isWarning
      ? 'text-[#D97706]'
      : 'text-[#DC2626]';
  const statusHeadline = isHealthy
    ? 'Healthy · All Good'
    : isWarning
      ? 'Warning · Needs Attention'
      : 'Critical · Action Needed';
  const statusBadgeClass = isHealthy
    ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
    : isWarning
      ? 'bg-amber-50 text-[#D97706] border-amber-200'
      : 'bg-red-50 text-[#DC2626] border-red-200';
  const actionBoxClass = isHealthy
    ? 'bg-emerald-50/70 border-emerald-200 text-[#102A43]'
    : isWarning
      ? 'bg-amber-50/80 border-amber-200 text-[#102A43]'
      : 'bg-red-50/80 border-red-200 text-[#102A43]';

  // Circular score gauge geometry
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - health.score / 100);

  const lastCommText = new Date(selectedPond.lastCommunication).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* 1. Pond Header & Quick Switcher */}
      <section aria-label="Pond Information" className="space-y-3 sm:space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">
                {selectedPond.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  selectedPond.sensorConnected
                    ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                    : 'bg-red-50 text-[#DC2626] border-red-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    selectedPond.sensorConnected ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                  }`}
                />
                {selectedPond.sensorConnected ? 'Live Sensors On' : 'Sensors Offline'}
              </span>
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500 tabular-nums">
              {formattedDate} · {formattedTime}
            </p>
          </div>

          <div className="w-full md:w-64">
            <label htmlFor="home-pond-select" className="sr-only">
              Selected Pond
            </label>
            <select
              id="home-pond-select"
              value={selectedPond.id}
              onChange={(e) => setSelectedPondId(e.target.value)}
              className="w-full h-9 sm:h-10 px-3 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm font-semibold text-[#102A43] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              {state.ponds.map((pond) => (
                <option key={pond.id} value={pond.id}>
                  {pond.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* One-tap Pond Status Switcher */}
        {pondStatuses.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {pondStatuses.map((p) => {
              const active = p.id === selectedPond.id;
              const dotColor =
                p.status === 'Healthy'
                  ? 'bg-[#16A34A]'
                  : p.status === 'Warning'
                    ? 'bg-[#D97706]'
                    : 'bg-[#DC2626]';
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPondId(p.id)}
                  className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 border transition-all ${
                    active
                      ? 'bg-[#102A43] text-white border-[#102A43] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                  <span className="truncate max-w-[160px] sm:max-w-none">{p.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Compact Farm & Pond Info Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          <div className="p-2.5 sm:p-3 bg-slate-50/80 border border-slate-200/90 rounded-xl flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#0D9488] shrink-0">
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] text-slate-500">Farmer</div>
              <div className="text-xs sm:text-sm font-semibold text-[#102A43] truncate">
                {state.settings.farmerName || 'Srinivas Rao'}
              </div>
            </div>
          </div>

          <div className="p-2.5 sm:p-3 bg-slate-50/80 border border-slate-200/90 rounded-xl flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#0D9488] shrink-0">
              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] text-slate-500">Farm</div>
              <div className="text-xs sm:text-sm font-semibold text-[#102A43] truncate">
                {state.settings.farmName}
              </div>
            </div>
          </div>

          <div className="p-2.5 sm:p-3 bg-slate-50/80 border border-slate-200/90 rounded-xl flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#0D9488] shrink-0">
              <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] text-slate-500">Pond Area</div>
              <div className="text-xs sm:text-sm font-semibold text-[#102A43] font-mono-num truncate">
                {selectedPond.areaAcres} Acres
              </div>
            </div>
          </div>

          <div className="p-2.5 sm:p-3 bg-slate-50/80 border border-slate-200/90 rounded-xl flex items-center gap-2.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#0D9488] shrink-0">
              <Waves className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] text-slate-500">Shrimp Stocked</div>
              <div className="text-xs sm:text-sm font-semibold text-[#102A43] font-mono-num truncate">
                {selectedPond.shrimpSeedCount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Overall Pond Health Hero Card */}
      <section
        aria-label="Overall Pond Health"
        className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-xs"
      >
        <div className="flex flex-col md:flex-row md:items-center gap-4 sm:gap-6">
          {/* Circular Score Gauge */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke={scoreStrokeColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-xl sm:text-2xl font-bold font-mono-num leading-none ${scoreTextColor}`}>
                  {health.score}
                </span>
                <span className="text-[10px] font-medium text-slate-400 mt-0.5">of 100</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] sm:text-xs font-medium text-slate-500">
                Overall Pond Health
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusBadgeClass}`}
              >
                {isHealthy ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : isWarning ? (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
                )}
                {statusHeadline}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#16A34A] font-medium">
                  {statusCounts.normal} Safe
                </span>
                {statusCounts.warning > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-[#D97706] font-medium">
                    {statusCounts.warning} Warning
                  </span>
                )}
                {statusCounts.critical > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-red-50 text-[#DC2626] font-medium">
                    {statusCounts.critical} Critical
                  </span>
                )}
                {statusCounts.missing > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                    {statusCounts.missing} Test Needed
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Plain-English Summary + Action Callout */}
          <div className="flex-1 space-y-2.5">
            <p className="text-xs sm:text-sm text-[#102A43] leading-relaxed">{health.explanation}</p>
            <div className={`p-2.5 sm:p-3 rounded-xl border flex items-start gap-2.5 ${actionBoxClass}`}>
              {isHealthy ? (
                <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              ) : isWarning ? (
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              ) : (
                <AlertOctagon className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <div className="text-[11px] sm:text-xs leading-snug">
                <span className="font-semibold">What to do now: </span>
                <span>{health.actionSummary}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. All Nine Water Quality Parameters */}
      <section aria-label="All Nine Water Quality Parameters">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 sm:gap-2 mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#102A43]">
              Water Quality at a Glance
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Green bar shows the safe zone · Dot shows current level
            </p>
          </div>
          <span className="text-[11px] sm:text-xs text-slate-500">
            5 Live Sensors · 4 Manual Tests
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
          {PARAMETER_ORDER.map((key, idx) => {
            const evalItem = health.parameters.find((p) => p.key === key);
            const meta = PARAMETER_METADATA[key];
            if (!evalItem) return null;

            const isLastOddMobile = idx === PARAMETER_ORDER.length - 1;
            const range = selectedPond.ranges[key];
            const bar = getRangeBarMetrics(key, evalItem.value, range);

            const cardTone =
              evalItem.status === 'Critical'
                ? 'border-red-300 bg-red-50/35'
                : evalItem.status === 'Warning'
                  ? 'border-amber-300 bg-amber-50/30'
                  : 'border-slate-200 bg-white';

            const dotTone =
              evalItem.status === 'Critical'
                ? 'bg-[#DC2626]'
                : evalItem.status === 'Warning'
                  ? 'bg-[#D97706]'
                  : 'bg-[#16A34A]';

            return (
              <div
                key={key}
                className={`p-2.5 sm:p-4 border rounded-xl shadow-xs flex flex-col justify-between gap-2 sm:gap-2.5 transition-colors ${cardTone} ${
                  isLastOddMobile ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                {/* Title + Plain-English Hint + Status Badge */}
                <div className="flex items-start justify-between gap-1.5 min-w-0">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-[#102A43] truncate">
                      <span className="sm:hidden">{key === 'do' ? 'Dissolved O₂' : meta.label}</span>
                      <span className="hidden sm:inline">{meta.label}</span>
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                      {PARAMETER_PLAIN_HINTS[key]}
                    </div>
                  </div>
                  <span
                    className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold border shrink-0 ${getStatusPillStyle(
                      evalItem.status
                    )}`}
                  >
                    {evalItem.status === 'Testing Required' ? 'Test' : evalItem.status}
                  </span>
                </div>

                {/* Big Reading + Source Tag */}
                <div className="flex items-baseline justify-between gap-1.5">
                  {evalItem.value !== null ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg sm:text-2xl font-bold text-[#102A43] font-mono-num">
                        {evalItem.value.toFixed(meta.decimals)}
                      </span>
                      <span className="text-[10px] sm:text-xs font-medium text-slate-500">
                        {evalItem.unit}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs sm:text-sm font-semibold text-slate-600">
                      Testing Required
                    </span>
                  )}
                  <span className="text-[10px] font-medium text-slate-400 shrink-0">
                    {meta.source === 'Sensor' ? 'Live' : 'Manual'}
                  </span>
                </div>

                {/* Visual Safe-Zone Range Bar */}
                <div className="space-y-1">
                  <div className="relative h-2 w-full rounded-full bg-slate-100 overflow-visible">
                    <div
                      className="absolute top-0 bottom-0 rounded-full bg-emerald-200/80"
                      style={{
                        left: `${bar.safeLeftPct}%`,
                        width: `${bar.safeWidthPct}%`,
                      }}
                    />
                    {bar.markerPct !== null && (
                      <span
                        className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-white shadow-xs ${dotTone}`}
                        style={{ left: `${bar.markerPct}%` }}
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] text-slate-500">
                    <span className="shrink-0">Safe</span>
                    <span className="font-mono-num font-medium text-slate-700 truncate">
                      {evalItem.safeRangeText}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Combined Pond Graph */}
      <section aria-label="Combined Pond Graph">
        <CombinedPondGraph pond={selectedPond} />
      </section>

      {/* 5. Recent Alerts & Upcoming Risk Outlook */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-start">
        {/* Recent Alerts */}
        <section
          aria-label="Recent Alerts"
          className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden"
        >
          <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#0D9488]" />
              <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Recent Alerts</h2>
            </div>
            <button
              type="button"
              onClick={() => setCurrentPage('alert-history')}
              className="text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {pondAlerts.length === 0 ? (
              <div className="px-4 py-6 sm:px-5 sm:py-8 text-xs sm:text-sm text-slate-500 text-center">
                All clear — no recent alerts for {selectedPond.name}.
              </div>
            ) : (
              pondAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="px-3.5 py-2.5 sm:px-5 sm:py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                          alert.severity === 'Critical'
                            ? 'bg-red-50 text-[#DC2626] border-red-200'
                            : 'bg-amber-50 text-[#D97706] border-amber-200'
                        }`}
                      >
                        {alert.severity}
                      </span>
                      <span className="font-medium text-[#102A43] truncate">
                        {alert.parameterLabel}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] sm:text-xs text-slate-500 tabular-nums">
                      {alert.date} · {alert.time}
                    </div>
                  </div>
                  <div className="font-mono-num font-semibold text-[#102A43] shrink-0">
                    {alert.value} {alert.unit}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Upcoming Risk Outlook */}
        <section
          aria-label="ML Prediction Summary"
          className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden"
        >
          <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#0D9488]" />
              <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">
                Upcoming Risk Outlook
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCurrentPage('ml-predictions')}
              className="text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap"
            >
              Full Forecast
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {predictionHighlights.length === 0 ? (
              <div className="px-4 py-6 sm:px-5 sm:py-8 text-xs sm:text-sm text-slate-500 text-center">
                Not enough data yet to project upcoming trends.
              </div>
            ) : (
              predictionHighlights.map((item) => {
                const riskPill =
                  item.risk === 'High'
                    ? 'bg-red-50 text-[#DC2626] border-red-200'
                    : item.risk === 'Moderate'
                      ? 'bg-amber-50 text-[#D97706] border-amber-200'
                      : 'bg-emerald-50 text-[#16A34A] border-emerald-200';
                return (
                  <div key={item.parameter} className="px-3.5 py-2.5 sm:px-5 sm:py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-[#102A43] truncate">{item.label}</span>
                      <div className="flex items-center gap-2 text-[11px] shrink-0">
                        <span className="text-slate-500">{item.expectedTimeWindow}</span>
                        <span className={`px-1.5 py-0.5 rounded font-semibold border ${riskPill}`}>
                          {item.risk} Risk
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-600">{item.preventiveAction}</p>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* 6. Sensor and Manual Data Status */}
      <section aria-label="Sensor and Manual Data Status" className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
        <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                selectedPond.sensorConnected
                  ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                  : 'bg-red-50 text-[#DC2626] border-red-200'
              }`}
            >
              {selectedPond.sensorConnected ? (
                <Wifi className="w-4 h-4" />
              ) : (
                <WifiOff className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs font-medium text-slate-500">
                Sensor Node ({selectedPond.sensorNodeId})
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#102A43]">
                <span className={selectedPond.sensorConnected ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
                  {selectedPond.sensorConnected ? 'Online & Streaming' : 'Disconnected'}
                </span>
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 tabular-nums truncate">
                Last sync: {lastCommText}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('sensor-monitoring')}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#0D9488] hover:bg-slate-100 whitespace-nowrap shrink-0 transition-colors"
          >
            View Sensors
          </button>
        </div>

        <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                latestManual
                  ? 'bg-teal-50 text-[#0D9488] border-teal-200'
                  : 'bg-amber-50 text-[#D97706] border-amber-200'
              }`}
            >
              <FlaskConical className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs font-medium text-slate-500">
                Manual Water Test
              </div>
              {latestManual ? (
                <>
                  <div className="text-xs sm:text-sm font-semibold text-[#102A43]">
                    Last tested{' '}
                    <span className="font-mono-num">{latestManual.testDate}</span>
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-500 tabular-nums truncate">
                    Submitted:{' '}
                    {new Date(latestManual.submittedAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs sm:text-sm font-semibold text-[#D97706]">
                    Testing Required
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-500 truncate">
                    Submit lab/kit test for {selectedPond.name}
                  </div>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('manual-testing')}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#0D9488] hover:bg-slate-100 whitespace-nowrap shrink-0 transition-colors"
          >
            {latestManual ? 'Log New Test' : 'Enter Test'}
          </button>
        </div>
      </section>
    </div>
  );
};
