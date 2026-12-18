import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../../data/aquacultureConfig';
import { useAquaGuard } from '../../context/AquaGuardContext';
import { activeForecastingModel } from '../../services/predictionEngine';
import type { ParameterKey } from '../../types/aquaguard';

export const MLPredictionsPage: React.FC = () => {
  const { state, selectedPond, setSelectedPondId } = useAquaGuard();
  const [selectedParam, setSelectedParam] = useState<ParameterKey>('do');

  const predictions = useMemo(
    () => activeForecastingModel.predictAllParameters(selectedPond),
    [selectedPond]
  );

  const activePrediction =
    predictions.find((p) => p.parameter === selectedParam) || predictions[0];
  const activeMeta = PARAMETER_METADATA[selectedParam];
  const activeRange = selectedPond.ranges[selectedParam];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">ML Predictions</h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
            Short-term water quality forecasts for {selectedPond.name} across 1h, 3h, 6h, 12h, and 24h horizons.
          </p>
        </div>

        <div className="w-full md:w-72">
          <label
            htmlFor="ml-pond-select"
            className="block text-[11px] sm:text-xs font-medium text-slate-600 mb-1 sm:mb-1.5"
          >
            Select Pond
          </label>
          <select
            id="ml-pond-select"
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

      {/* Replaceable Model Architecture Notice */}
      <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl text-[11px] sm:text-xs text-slate-700">
        <span className="font-semibold text-[#102A43]">
          Forecasting Engine ({activeForecastingModel.modelName}):
        </span>{' '}
        {activeForecastingModel.modelDescription} Values shown are heuristic projections from pond history, not laboratory-validated ML outputs.
      </div>

      {/* Prediction Graph */}
      <section className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">
              24-Hour Trajectory Forecast — {activeMeta.label} ({activeRange.unit})
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Trend: {activePrediction.trend} · Risk: {activePrediction.risk} ·{' '}
              {activePrediction.expectedTimeWindow}
            </p>
          </div>

          <select
            aria-label="Select parameter for forecast chart"
            value={selectedParam}
            onChange={(e) => setSelectedParam(e.target.value as ParameterKey)}
            className="h-9 px-2.5 sm:px-3 bg-white border border-slate-300 rounded-md text-xs font-semibold text-[#102A43] self-start sm:self-auto"
          >
            {PARAMETER_ORDER.map((k) => (
              <option key={k} value={k}>
                {PARAMETER_METADATA[k].label}
              </option>
            ))}
          </select>
        </div>

        {activePrediction.horizons.length === 0 ? (
          <div className="h-52 sm:h-64 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-600 px-4 text-center">
            No manual test baseline available for {activeMeta.label}. Submit a manual test to generate trend projections.
          </div>
        ) : (
          <div className="h-56 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={activePrediction.horizons}
                margin={{ top: 10, right: 16, left: -8, bottom: 4 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="horizonLabel"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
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
                  formatter={(v) => [
                    `${v ?? ''} ${activeRange.unit}`,
                    activeMeta.shortLabel,
                  ]}
                />
                <ReferenceLine
                  y={activeRange.max}
                  stroke="#D97706"
                  strokeDasharray="4 4"
                  label={{ value: 'Max', fontSize: 10, fill: '#D97706', position: 'insideTopRight' }}
                />
                {activeRange.min > 0 && (
                  <ReferenceLine
                    y={activeRange.min}
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    label={{ value: 'Min', fontSize: 10, fill: '#D97706', position: 'insideBottomRight' }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="predictedValue"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#102A43', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#0D9488', stroke: '#FFFFFF', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* All 9 Parameters Forecast Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200">
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">
            Parameter Forecast Matrix (1h – 24h)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-3 font-semibold">Parameter</th>
                <th className="py-3 px-3 font-semibold text-right">Now</th>
                <th className="py-3 px-3 font-semibold text-right">1h</th>
                <th className="py-3 px-3 font-semibold text-right">3h</th>
                <th className="py-3 px-3 font-semibold text-right">6h</th>
                <th className="py-3 px-3 font-semibold text-right">12h</th>
                <th className="py-3 px-3 font-semibold text-right">24h</th>
                <th className="py-3 px-3 font-semibold">Trend</th>
                <th className="py-3 px-3 font-semibold">Risk</th>
                <th className="py-3 px-3 font-semibold">Time Window</th>
                <th className="py-3 px-3 font-semibold">Preventive Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {predictions.map((pred) => {
                const dec = PARAMETER_METADATA[pred.parameter].decimals;
                const getH = (lbl: string) => {
                  const pt = pred.horizons.find((h) => h.horizonLabel === lbl);
                  return pt ? pt.predictedValue.toFixed(dec) : '—';
                };
                return (
                  <tr
                    key={pred.parameter}
                    onClick={() => setSelectedParam(pred.parameter)}
                    className={`cursor-pointer hover:bg-slate-50 ${
                      selectedParam === pred.parameter ? 'bg-slate-50' : ''
                    }`}
                  >
                    <td className="py-3 px-3 font-medium text-[#102A43] whitespace-nowrap">
                      {pred.label}{' '}
                      <span className="text-xs text-slate-400">({pred.unit})</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num">
                      {pred.currentValue !== null ? pred.currentValue.toFixed(dec) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num">{getH('1h')}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{getH('3h')}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{getH('6h')}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{getH('12h')}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#102A43]">
                      {getH('24h')}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-700">{pred.trend}</td>
                    <td className="py-3 px-3 whitespace-nowrap font-semibold">
                      <span
                        className={
                          pred.risk === 'High'
                            ? 'text-[#DC2626]'
                            : pred.risk === 'Moderate'
                              ? 'text-[#D97706]'
                              : pred.risk === 'Low'
                                ? 'text-[#16A34A]'
                                : 'text-slate-500'
                        }
                      >
                        {pred.risk}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {pred.expectedTimeWindow}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 min-w-[220px]">
                      {pred.preventiveAction}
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
