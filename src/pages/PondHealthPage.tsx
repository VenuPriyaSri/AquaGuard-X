import React, { useMemo } from 'react';
import { PARAMETER_METADATA } from '../data/aquacultureConfig';
import { useAquaGuard } from '../context/AquaGuardContext';
import { evaluatePondHealth } from '../services/pondHealthEngine';
import { CombinedPondGraph } from '../components/charts/CombinedPondGraph';
import { StatusLabel } from '../components/common/StatusLabel';

export const PondHealthPage: React.FC = () => {
  const { state, selectedPond, setSelectedPondId } = useAquaGuard();

  const health = useMemo(() => evaluatePondHealth(selectedPond), [selectedPond]);

  const scoreColorClass =
    health.status === 'Healthy'
      ? 'text-[#16A34A]'
      : health.status === 'Warning'
        ? 'text-[#D97706]'
        : 'text-[#DC2626]';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Page Header & Pond Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">Pond Health</h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
            Combined water quality analysis across live sensors and manual tests for {selectedPond.name}.
          </p>
        </div>

        <div className="w-full md:w-72">
          <label
            htmlFor="health-pond-select"
            className="block text-[11px] sm:text-xs font-medium text-slate-600 mb-1 sm:mb-1.5"
          >
            Selected Pond
          </label>
          <select
            id="health-pond-select"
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

      {/* Overall Pond Health Summary */}
      <section className="p-3.5 sm:p-6 bg-white border border-slate-200 rounded-xl shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-6">
          <div className="flex items-baseline gap-4">
            <div>
              <div className="text-[11px] sm:text-xs font-medium text-slate-500">Overall Pond Health Score</div>
              <div className="mt-0.5 sm:mt-1 flex items-baseline gap-1.5 sm:gap-2">
                <span className={`text-3xl sm:text-4xl font-bold font-mono-num ${scoreColorClass}`}>
                  {health.score}
                </span>
                <span className="text-xs sm:text-base text-slate-400 font-mono-num">/ 100</span>
              </div>
            </div>

            <div className="pl-3.5 sm:pl-4 border-l border-slate-200">
              <div className="text-[11px] sm:text-xs font-medium text-slate-500 mb-1">Condition</div>
              <StatusLabel status={health.status} />
            </div>
          </div>

          <div className="flex-1 max-w-2xl space-y-1.5 sm:space-y-2">
            <p className="text-xs sm:text-sm text-[#102A43] font-medium">{health.explanation}</p>
            <p className="text-[11px] sm:text-xs text-slate-600">
              <span className="font-semibold text-[#102A43]">Recommended Action:</span>{' '}
              {health.actionSummary}
            </p>
            {(health.hasMissingData || health.hasOutdatedData) && (
              <p className="text-[11px] sm:text-xs font-medium text-[#D97706]">
                Data Completeness Notice:{' '}
                {health.hasMissingData && `Missing manual tests (${health.missingParameters.join(', ')}). `}
                {health.hasOutdatedData && `Outdated readings (${health.outdatedParameters.join(', ')}).`}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ONE Main Interactive Combined Graph */}
      <section aria-label="Combined Water Quality Graph">
        <CombinedPondGraph pond={selectedPond} showPondName={false} />
      </section>

      {/* Parameter Status Table (All 9 Parameters) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200">
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">All 9 Parameters Status</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] sm:text-xs text-slate-500">
                <th className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold">Parameter</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold">Source</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold text-right">Current Value</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold">Configured Safe Range</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold">Status</th>
                <th className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {health.parameters.map((param) => {
                const decimals = PARAMETER_METADATA[param.key].decimals;
                return (
                  <tr key={param.key} className="hover:bg-slate-50">
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-medium text-[#102A43] whitespace-nowrap">
                      {param.label}
                    </td>
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-xs text-slate-500 whitespace-nowrap">
                      {param.source}
                    </td>
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-right font-mono-num font-semibold text-[#102A43] whitespace-nowrap">
                      {param.value !== null
                        ? `${param.value.toFixed(decimals)} ${param.unit}`
                        : 'Testing Required'}
                    </td>
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                      {param.safeRangeText}
                    </td>
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 whitespace-nowrap">
                      <StatusLabel status={param.status} compact />
                    </td>
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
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
