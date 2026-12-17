import React, { useEffect, useMemo, useState } from 'react';
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../data/aquacultureConfig';
import { useAquaGuard } from '../context/AquaGuardContext';
import { evaluatePondHealth, getLatestManualTest } from '../services/pondHealthEngine';
import { activeForecastingModel } from '../services/predictionEngine';
import { CombinedPondGraph } from '../components/charts/CombinedPondGraph';
import { StatusLabel } from '../components/common/StatusLabel';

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

  const pondAlerts = useMemo(() => {
    return state.alertHistory.filter((a) => a.pondId === selectedPond.id).slice(0, 5);
  }, [state.alertHistory, selectedPond.id]);

  // Prioritize High and Moderate risks first, otherwise display key upcoming forecasts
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

  const overallDisplayStatus: 'Normal' | 'Warning' | 'Critical' =
    health.status === 'Healthy' ? 'Normal' : health.status;

  const scoreColorClass =
    overallDisplayStatus === 'Normal'
      ? 'text-[#16A34A]'
      : overallDisplayStatus === 'Warning'
        ? 'text-[#D97706]'
        : 'text-[#DC2626]';

  const lastCommText = new Date(selectedPond.lastCommunication).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="space-y-8">
      {/* 2. Pond Information */}
      <section aria-label="Pond Information" className="pb-6 border-b border-slate-200 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#102A43] tracking-tight">
              {selectedPond.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600 tabular-nums">
              {formattedDate} · {formattedTime}
            </p>
          </div>

          <div className="w-full md:w-72">
            <label
              htmlFor="home-pond-select"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Selected Pond
            </label>
            <select
              id="home-pond-select"
              value={selectedPond.id}
              onChange={(e) => setSelectedPondId(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-medium text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              {state.ponds.map((pond) => (
                <option key={pond.id} value={pond.id}>
                  {pond.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-500">Farmer Name</div>
            <div className="mt-1 text-sm font-semibold text-[#102A43] truncate">
              {state.settings.farmerName || 'Srinivas Rao'}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-500">Farm Name</div>
            <div className="mt-1 text-sm font-semibold text-[#102A43] truncate">
              {state.settings.farmName}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-500">Pond Name</div>
            <div className="mt-1 text-sm font-semibold text-[#102A43] truncate">
              {selectedPond.name}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-500">Pond Area</div>
            <div className="mt-1 text-sm font-semibold text-[#102A43] font-mono-num">
              {selectedPond.areaAcres} Acres
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg col-span-2 sm:col-span-1">
            <div className="text-xs text-slate-500">Shrimp Seed Count</div>
            <div className="mt-1 text-sm font-semibold text-[#102A43] font-mono-num">
              {selectedPond.shrimpSeedCount.toLocaleString()}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Overall Pond Health */}
      <section aria-label="Overall Pond Health" className="p-5 bg-white border border-slate-200 rounded-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-baseline gap-5">
            <div>
              <div className="text-xs font-medium text-slate-500">Pond Health Score</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className={`text-4xl font-bold font-mono-num ${scoreColorClass}`}>
                  {health.score}
                </span>
                <span className="text-sm text-slate-400 font-mono-num">/ 100</span>
              </div>
            </div>

            <div className="pl-5 border-l border-slate-200">
              <div className="text-xs font-medium text-slate-500 mb-1">Overall Status</div>
              <StatusLabel status={overallDisplayStatus} />
            </div>
          </div>

          <div className="flex-1 max-w-2xl space-y-1.5">
            <p className="text-sm font-medium text-[#102A43]">{health.explanation}</p>
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-[#102A43]">Recommended Action:</span>{' '}
              {health.actionSummary}
            </p>
          </div>
        </div>
      </section>

      {/* 4. All Nine Water Quality Parameters */}
      <section aria-label="All Nine Water Quality Parameters">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-semibold text-[#102A43]">Water Quality Parameters</h2>
          <span className="text-xs text-slate-500">
            5 Live Sensor Readings · 4 Latest Saved Manual Tests
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PARAMETER_ORDER.map((key) => {
            const evalItem = health.parameters.find((p) => p.key === key);
            const meta = PARAMETER_METADATA[key];
            if (!evalItem) return null;

            return (
              <div
                key={key}
                className="p-4 bg-white border border-slate-200 rounded-lg flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#102A43]">{meta.label}</span>
                  <span className="text-[11px] font-medium text-slate-400">{meta.source}</span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  {evalItem.value !== null ? (
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-bold text-[#102A43] font-mono-num">
                        {evalItem.value.toFixed(meta.decimals)}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{evalItem.unit}</span>
                    </div>
                  ) : (
                    <span className="text-sm font-semibold text-slate-600">Testing Required</span>
                  )}
                  <StatusLabel status={evalItem.status} compact />
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Normal Range</span>
                  <span className="font-mono-num font-medium text-slate-700">
                    {evalItem.safeRangeText}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Combined Pond Graph */}
      <section aria-label="Combined Pond Graph">
        <CombinedPondGraph pond={selectedPond} />
      </section>

      {/* 6. Recent Alerts & 7. ML Prediction Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Recent Alerts */}
        <section aria-label="Recent Alerts" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#102A43]">Recent Alerts</h2>
            <button
              type="button"
              onClick={() => setCurrentPage('alert-history')}
              className="text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap"
            >
              View Alert History
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {pondAlerts.length === 0 ? (
              <div className="px-5 py-8 text-sm text-slate-500 text-center">
                No recent alerts recorded for {selectedPond.name}.
              </div>
            ) : (
              pondAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <StatusLabel
                        status={alert.severity === 'Critical' ? 'Critical' : 'Warning'}
                        compact
                      />
                      <span className="font-medium text-[#102A43] truncate">
                        {alert.parameterLabel}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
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

        {/* ML Prediction Summary */}
        <section aria-label="ML Prediction Summary" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#102A43]">ML Prediction Summary</h2>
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
              <div className="px-5 py-8 text-sm text-slate-500 text-center">
                Insufficient data to generate parameter risk summary.
              </div>
            ) : (
              predictionHighlights.map((item) => (
                <div key={item.parameter} className="px-5 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-[#102A43]">{item.label}</span>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span className="text-slate-500">{item.expectedTimeWindow}</span>
                      <span
                        className={`font-semibold ${
                          item.risk === 'High'
                            ? 'text-[#DC2626]'
                            : item.risk === 'Moderate'
                              ? 'text-[#D97706]'
                              : 'text-[#16A34A]'
                        }`}
                      >
                        {item.risk} Risk
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{item.preventiveAction}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* 8. Sensor and Manual Data Status */}
      <section aria-label="Sensor and Manual Data Status" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Sensor Node Status</div>
            <div className="mt-1 text-sm font-semibold text-[#102A43]">
              <span className="font-mono-num">{selectedPond.sensorNodeId}</span> ·{' '}
              <span className={selectedPond.sensorConnected ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
                {selectedPond.sensorConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Last communication: {lastCommText}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('sensor-monitoring')}
            className="text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap shrink-0"
          >
            Sensor Details
          </button>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Manual Water Test Status</div>
            {latestManual ? (
              <>
                <div className="mt-1 text-sm font-semibold text-[#102A43]">
                  Last Test Date:{' '}
                  <span className="font-mono-num">{latestManual.testDate}</span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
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
                <div className="mt-1 text-sm font-semibold text-[#D97706]">Testing Required</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  No manual water test submitted for {selectedPond.name}.
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('manual-testing')}
            className="text-xs font-semibold text-[#0D9488] hover:underline whitespace-nowrap shrink-0"
          >
            {latestManual ? 'Log New Test' : 'Enter Test'}
          </button>
        </div>
      </section>
    </div>
  );
};
