import React, { useEffect, useState } from 'react';
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../../data/aquacultureConfig';
import { useAquaGuard } from '../../context/AquaGuardContext';
import type { ParameterKey, ParameterRange, PondRanges } from '../../types/aquaguard';

export const RangeConfigurationPage: React.FC = () => {
  const { state, selectedPond, setSelectedPondId, updatePondRanges, restoreDefaultRanges } =
    useAquaGuard();

  const [draftRanges, setDraftRanges] = useState<PondRanges>(selectedPond.ranges);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setDraftRanges(selectedPond.ranges);
    setSavedNotice('');
  }, [selectedPond.id, selectedPond.ranges]);

  const handleFieldChange = (
    key: ParameterKey,
    field: keyof Omit<ParameterRange, 'unit'>,
    rawVal: string
  ) => {
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    setSavedNotice('');
    setDraftRanges((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: num,
      },
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePondRanges(selectedPond.id, draftRanges);
    setSavedNotice(`Saved custom sensor & test ranges for ${selectedPond.name}.`);
  };

  const handleRestoreDefaults = () => {
    restoreDefaultRanges(selectedPond.id);
    setSavedNotice(`Restored starting default ranges for ${selectedPond.name}.`);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">
            Sensor Range Configuration
          </h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
            Configure acceptable, warning, and critical thresholds per pond for all 9 water quality parameters.
          </p>
        </div>

        <div className="w-full md:w-72">
          <label
            htmlFor="rc-pond-select"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Configure Pond
          </label>
          <select
            id="rc-pond-select"
            value={selectedPond.id}
            onChange={(e) => setSelectedPondId(e.target.value)}
            className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-medium text-[#102A43]"
          >
            {state.ponds.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl text-[11px] sm:text-xs text-slate-700">
        Starting ranges reflect general shrimp aquaculture guidelines and remain fully editable per pond. Please verify thresholds with an aquaculture specialist for your stocking density and salinity conditions.
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 px-3 font-semibold">Parameter</th>
                  <th className="py-3 px-3 font-semibold">Unit</th>
                  <th className="py-3 px-3 font-semibold">Safe Min</th>
                  <th className="py-3 px-3 font-semibold">Safe Max</th>
                  <th className="py-3 px-3 font-semibold">Warning Low</th>
                  <th className="py-3 px-3 font-semibold">Warning High</th>
                  <th className="py-3 px-3 font-semibold">Critical Low</th>
                  <th className="py-3 px-3 font-semibold">Critical High</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PARAMETER_ORDER.map((key) => {
                  const meta = PARAMETER_METADATA[key];
                  const r = draftRanges[key];
                  return (
                    <tr key={key} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-medium text-[#102A43] whitespace-nowrap">
                        {meta.label}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{r.unit}</td>
                      {(
                        [
                          'min',
                          'max',
                          'warningLow',
                          'warningHigh',
                          'criticalLow',
                          'criticalHigh',
                        ] as const
                      ).map((field) => (
                        <td key={field} className="py-2.5 px-2">
                          <input
                            type="number"
                            step={meta.step}
                            value={r[field]}
                            onChange={(e) => handleFieldChange(key, field, e.target.value)}
                            aria-label={`${meta.label} ${field}`}
                            className="w-20 h-9 px-2 bg-white border border-slate-300 rounded text-xs font-mono-num text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {savedNotice && <p className="text-xs font-semibold text-[#16A34A]">{savedNotice}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="h-10 px-5 rounded-md bg-[#0D9488] hover:bg-[#0f766e] text-white text-sm font-semibold transition-colors"
          >
            Save Ranges
          </button>
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="h-10 px-5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-[#102A43] transition-colors"
          >
            Restore Default Ranges
          </button>
        </div>
      </form>
    </div>
  );
};
