import React, { useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { useAquaGuard } from '../../context/AquaGuardContext';
import { evaluatePondHealth } from '../../services/pondHealthEngine';
import { StatusLabel } from '../../components/common/StatusLabel';

export const PondManagementPage: React.FC = () => {
  const { state, selectedPondId, setSelectedPondId, addPond, updatePond, removePond } = useAquaGuard();

  const [editingPondId, setEditingPondId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [areaAcres, setAreaAcres] = useState('');
  const [seedCount, setSeedCount] = useState('');
  const [stockingDate, setStockingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const nextAutoId = (() => {
    const nums = state.ponds
      .map((p) => Number(p.id.replace('POND-', '')))
      .filter((n) => !Number.isNaN(n));
    const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 1;
    return `POND-${String(nextNum).padStart(3, '0')}`;
  })();

  const resetForm = () => {
    setEditingPondId(null);
    setName('');
    setAreaAcres('');
    setSeedCount('');
    setStockingDate(new Date().toISOString().slice(0, 10));
    setError('');
  };

  const handleEditClick = (pondId: string) => {
    const target = state.ponds.find((p) => p.id === pondId);
    if (!target) return;
    setEditingPondId(target.id);
    setName(target.name);
    setAreaAcres(String(target.areaAcres));
    setSeedCount(String(target.shrimpSeedCount));
    setStockingDate(target.stockingDate);
    setMessage('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const areaVal = Number(areaAcres);
    const seedVal = Number(seedCount);

    if (!name.trim() || !stockingDate || Number.isNaN(areaVal) || areaVal <= 0 || Number.isNaN(seedVal) || seedVal <= 0) {
      setError('Enter a valid pond name, positive area in acres, seed count, and stocking date.');
      return;
    }

    if (editingPondId) {
      updatePond(editingPondId, {
        name,
        areaAcres: areaVal,
        shrimpSeedCount: seedVal,
        stockingDate,
      });
      setMessage(`Updated ${name.trim()} (${editingPondId}).`);
      resetForm();
    } else {
      const created = addPond({
        name,
        areaAcres: areaVal,
        shrimpSeedCount: seedVal,
        stockingDate,
      });
      setMessage(
        `Created ${created.name} (${created.id}) with separate sensor and manual testing records.`
      );
      resetForm();
    }
  };

  const handleRemove = (pondId: string, pondName: string) => {
    setError('');
    setMessage('');
    const ok = removePond(pondId);
    if (!ok) {
      setError('At least one pond must remain in the system.');
      return;
    }
    if (editingPondId === pondId) resetForm();
    setMessage(`Removed ${pondName}.`);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="pb-4 sm:pb-5 border-b border-slate-200">
        <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">Pond Management</h1>
        <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
          Add, edit, or remove shrimp ponds. Each pond maintains completely separate sensors, tests, health scores, and alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Add / Edit Pond Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4"
        >
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">
            {editingPondId ? `Edit Pond (${editingPondId})` : 'Add New Pond'}
          </h2>

          <div>
            <label htmlFor="pm-id" className="block text-xs font-medium text-slate-600 mb-1">
              Pond ID (Auto-generated)
            </label>
            <input
              id="pm-id"
              type="text"
              readOnly
              value={editingPondId || nextAutoId}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-md text-sm font-mono-num text-slate-600"
            />
          </div>

          <div>
            <label htmlFor="pm-name" className="block text-xs font-medium text-slate-600 mb-1">
              Pond Name
            </label>
            <input
              id="pm-name"
              type="text"
              placeholder="e.g. Pond D4 — North Channel"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label htmlFor="pm-area" className="block text-xs font-medium text-slate-600 mb-1">
                Pond Area (Acres)
              </label>
              <input
                id="pm-area"
                type="number"
                step="0.1"
                min="0.1"
                placeholder="e.g. 2.0"
                value={areaAcres}
                onChange={(e) => setAreaAcres(e.target.value)}
                required
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label htmlFor="pm-seed" className="block text-xs font-medium text-slate-600 mb-1">
                Shrimp Seed Count
              </label>
              <input
                id="pm-seed"
                type="number"
                step="1000"
                min="1000"
                placeholder="e.g. 200000"
                value={seedCount}
                onChange={(e) => setSeedCount(e.target.value)}
                required
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pm-date" className="block text-xs font-medium text-slate-600 mb-1">
              Stocking Date
            </label>
            <input
              id="pm-date"
              type="date"
              value={stockingDate}
              onChange={(e) => setStockingDate(e.target.value)}
              required
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
          {message && <p className="text-xs font-medium text-[#16A34A]">{message}</p>}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 h-10 px-4 rounded-md bg-[#0D9488] hover:bg-[#0f766e] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{editingPondId ? 'Save Pond Changes' : 'Add Pond'}</span>
            </button>
            {editingPondId && (
              <button
                type="button"
                onClick={resetForm}
                className="h-10 px-4 rounded-md border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Pond Directory */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Configured Ponds</h2>
            <span className="text-xs text-slate-500 tabular-nums">{state.ponds.length} total</span>
          </div>

          <div className="divide-y divide-slate-100">
            {state.ponds.map((pond) => {
              const evalResult = evaluatePondHealth(pond);
              const isSelected = pond.id === selectedPondId;
              return (
                <div
                  key={pond.id}
                  className={`p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${
                    isSelected ? 'bg-slate-50' : 'bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-sm font-semibold text-[#102A43]">{pond.name}</span>
                      <span className="text-xs font-mono-num text-slate-500">{pond.id}</span>
                      <StatusLabel status={evalResult.status} compact />
                    </div>
                    <div className="text-xs text-slate-600 tabular-nums">
                      Area: <span className="font-mono-num">{pond.areaAcres} acres</span> · Seed:{' '}
                      <span className="font-mono-num">{pond.shrimpSeedCount.toLocaleString()}</span> ·
                      Stocked: <span className="font-mono-num">{pond.stockingDate}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Node: <span className="font-mono-num">{pond.sensorNodeId}</span> · Manual Tests:{' '}
                      <span className="font-mono-num">{pond.manualTests.length}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedPondId(pond.id)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#102A43] text-white border-[#102A43]'
                          : 'bg-white text-[#102A43] border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select Pond'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditClick(pond.id)}
                      className="p-2 rounded border border-slate-200 text-slate-600 hover:text-[#102A43] hover:bg-slate-50"
                      aria-label={`Edit ${pond.name}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(pond.id, pond.name)}
                      className="p-2 rounded border border-slate-200 text-slate-600 hover:text-[#DC2626] hover:bg-red-50"
                      aria-label={`Remove ${pond.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
