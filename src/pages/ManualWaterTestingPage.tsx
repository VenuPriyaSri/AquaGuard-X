import React, { useEffect, useState } from 'react';
import { PARAMETER_METADATA } from '../data/aquacultureConfig';
import { useAquaGuard } from '../context/AquaGuardContext';
import { evaluateParameterValue, getLatestManualTest } from '../services/pondHealthEngine';
import { StatusLabel } from '../components/common/StatusLabel';

export const ManualWaterTestingPage: React.FC = () => {
  const { state, selectedPond, setSelectedPondId, submitManualTest } = useAquaGuard();

  const [formPondId, setFormPondId] = useState<string>(selectedPond.id);
  const [testDate, setTestDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [ammonia, setAmmonia] = useState<string>('');
  const [nitrite, setNitrite] = useState<string>('');
  const [nitrate, setNitrate] = useState<string>('');
  const [alkalinity, setAlkalinity] = useState<string>('');
  const [savedBanner, setSavedBanner] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    setFormPondId(selectedPond.id);
  }, [selectedPond.id]);

  const activePond = state.ponds.find((p) => p.id === formPondId) || selectedPond;
  const latestTest = getLatestManualTest(activePond);

  const handlePondChange = (newId: string) => {
    setFormPondId(newId);
    setSelectedPondId(newId);
    setSavedBanner('');
    setFormError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSavedBanner('');

    const aVal = Number(ammonia);
    const niVal = Number(nitrite);
    const naVal = Number(nitrate);
    const alkVal = Number(alkalinity);

    if (
      ammonia.trim() === '' ||
      nitrite.trim() === '' ||
      nitrate.trim() === '' ||
      alkalinity.trim() === '' ||
      Number.isNaN(aVal) ||
      Number.isNaN(niVal) ||
      Number.isNaN(naVal) ||
      Number.isNaN(alkVal)
    ) {
      setFormError('Please enter valid numeric values for all four manual test parameters.');
      return;
    }

    if (aVal < 0 || niVal < 0 || naVal < 0 || alkVal < 0) {
      setFormError('Test values cannot be negative.');
      return;
    }

    submitManualTest({
      pondId: activePond.id,
      testDate,
      ammonia: aVal,
      nitrite: niVal,
      nitrate: naVal,
      alkalinity: alkVal,
    });

    setAmmonia('');
    setNitrite('');
    setNitrate('');
    setAlkalinity('');
    setSavedBanner(`Manual test results saved for ${activePond.name} (${testDate}).`);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="pb-4 sm:pb-5 border-b border-slate-200">
        <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">Manual Water Testing</h1>
        <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
          Enter manual lab or field test kit results. Submitted values remain fixed until a new test is saved.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Manual Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4"
        >
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Record New Test Results</h2>

          <div>
            <label htmlFor="manual-pond" className="block text-xs font-medium text-slate-600 mb-1">
              Pond
            </label>
            <select
              id="manual-pond"
              value={activePond.id}
              onChange={(e) => handlePondChange(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-medium text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              {state.ponds.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="manual-date" className="block text-xs font-medium text-slate-600 mb-1">
              Test Date
            </label>
            <input
              id="manual-date"
              type="date"
              value={testDate}
              onChange={(e) => setTestDate(e.target.value)}
              required
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label htmlFor="manual-ammonia" className="block text-xs font-medium text-slate-600 mb-1">
                Ammonia (mg/L)
              </label>
              <input
                id="manual-ammonia"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 0.05"
                value={ammonia}
                onChange={(e) => setAmmonia(e.target.value)}
                required
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label htmlFor="manual-nitrite" className="block text-xs font-medium text-slate-600 mb-1">
                Nitrite (mg/L)
              </label>
              <input
                id="manual-nitrite"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 0.10"
                value={nitrite}
                onChange={(e) => setNitrite(e.target.value)}
                required
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label htmlFor="manual-nitrate" className="block text-xs font-medium text-slate-600 mb-1">
                Nitrate (mg/L)
              </label>
              <input
                id="manual-nitrate"
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g. 12.0"
                value={nitrate}
                onChange={(e) => setNitrate(e.target.value)}
                required
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label htmlFor="manual-alkalinity" className="block text-xs font-medium text-slate-600 mb-1">
                Alkalinity (mg/L)
              </label>
              <input
                id="manual-alkalinity"
                type="number"
                step="1"
                min="0"
                placeholder="e.g. 125"
                value={alkalinity}
                onChange={(e) => setAlkalinity(e.target.value)}
                required
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          {formError && <p className="text-xs font-medium text-[#DC2626]">{formError}</p>}
          {savedBanner && <p className="text-xs font-medium text-[#16A34A]">{savedBanner}</p>}

          <button
            type="submit"
            className="w-full h-11 px-4 rounded-md bg-[#0D9488] hover:bg-[#0f766e] text-white text-sm font-semibold transition-colors"
          >
            Save Results
          </button>
        </form>

        {/* Latest Submitted Values & History */}
        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          <div className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4">
              <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">
                Latest Submitted Results — {activePond.name}
              </h2>
              {latestTest ? (
                <span className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
                  Test Date: {latestTest.testDate}
                </span>
              ) : (
                <StatusLabel status="Testing Required" compact />
              )}
            </div>

            {!latestTest ? (
              <div className="p-4 sm:p-6 bg-slate-50 border border-slate-200 rounded-lg text-center">
                <p className="text-xs sm:text-sm font-semibold text-[#102A43]">Testing Required</p>
                <p className="mt-1 text-[11px] sm:text-xs text-slate-600">
                  No manual water test has been submitted for {activePond.name} yet. Enter Ammonia,
                  Nitrite, Nitrate, and Alkalinity values to complete pond health analysis.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                {(['ammonia', 'nitrite', 'nitrate', 'alkalinity'] as const).map((k) => {
                  const meta = PARAMETER_METADATA[k];
                  const val = latestTest[k];
                  const status = evaluateParameterValue(k, val, activePond.ranges[k]);
                  return (
                    <div key={k} className="p-2.5 sm:p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <div className="text-[11px] sm:text-xs text-slate-500">{meta.label}</div>
                      <div className="mt-0.5 sm:mt-1 text-base sm:text-lg font-bold text-[#102A43] font-mono-num">
                        {val.toFixed(meta.decimals)}{' '}
                        <span className="text-[10px] sm:text-xs font-normal text-slate-500">{meta.unit}</span>
                      </div>
                      <div className="mt-1 sm:mt-1.5">
                        <StatusLabel status={status} compact />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200">
              <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Previous Test History</h2>
            </div>

            {activePond.manualTests.length === 0 ? (
              <div className="px-5 py-8 text-sm text-slate-500 text-center">
                No previous manual water test records for this pond.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 px-4 font-semibold">Test Date</th>
                      <th className="py-3 px-4 font-semibold text-right">Ammonia</th>
                      <th className="py-3 px-4 font-semibold text-right">Nitrite</th>
                      <th className="py-3 px-4 font-semibold text-right">Nitrate</th>
                      <th className="py-3 px-4 font-semibold text-right">Alkalinity</th>
                      <th className="py-3 px-4 font-semibold">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activePond.manualTests.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono-num font-medium text-[#102A43]">
                          {rec.testDate}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          {rec.ammonia.toFixed(2)} mg/L
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          {rec.nitrite.toFixed(2)} mg/L
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          {rec.nitrate.toFixed(1)} mg/L
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          {rec.alkalinity.toFixed(0)} mg/L
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">
                          {new Date(rec.submittedAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
