import React, { useEffect, useState } from 'react';
import { useAquaGuard } from '../../context/AquaGuardContext';
import type { AlertLanguage, FarmSettings } from '../../types/aquaguard';

export const SettingsPage: React.FC = () => {
  const { state, updateSettings, setSelectedPondId } = useAquaGuard();
  const [form, setForm] = useState<FarmSettings>(state.settings);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setForm(state.settings);
  }, [state.settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...form,
      escalationWaitSeconds: Math.max(30, Math.min(60, Number(form.escalationWaitSeconds) || 45)),
      consecutiveReadingsRequired: Math.max(1, Math.min(5, Number(form.consecutiveReadingsRequired) || 2)),
      alertCooldownMinutes: Math.max(1, Math.min(120, Number(form.alertCooldownMinutes) || 15)),
    });
    setSelectedPondId(form.defaultPondId);
    setSavedMsg('Settings saved. Automated voice alert language and preferences updated.');
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-3xl">
      <div className="pb-4 sm:pb-5 border-b border-slate-200">
        <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">Settings</h1>
        <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
          Configure voice alert language, company and farm profile, notification rules, and default pond.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        <div className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4">
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Language & Default Pond</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-lang" className="block text-xs font-medium text-slate-600 mb-1">
                Automated Voice Alert Language
              </label>
              <select
                id="set-lang"
                value={form.language}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, language: e.target.value as AlertLanguage });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-medium text-[#102A43]"
              >
                <option value="English">English</option>
                <option value="Telugu">Telugu</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-default-pond" className="block text-xs font-medium text-slate-600 mb-1">
                Default Pond
              </label>
              <select
                id="set-default-pond"
                value={form.defaultPondId}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, defaultPondId: e.target.value });
                }}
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
        </div>

        <div className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4">
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Farmer, Company & Farm Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-farmer" className="block text-xs font-medium text-slate-600 mb-1">
                Farmer Name
              </label>
              <input
                id="set-farmer"
                type="text"
                value={form.farmerName || ''}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, farmerName: e.target.value });
                }}
                placeholder="e.g. Srinivas Rao"
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="set-company" className="block text-xs font-medium text-slate-600 mb-1">
                Company Name
              </label>
              <input
                id="set-company"
                type="text"
                value={form.companyName}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, companyName: e.target.value });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="set-mobile" className="block text-xs font-medium text-slate-600 mb-1">
                Registered Mobile Number
              </label>
              <input
                id="set-mobile"
                type="tel"
                value={form.registeredMobile}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, registeredMobile: e.target.value });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="set-farm" className="block text-xs font-medium text-slate-600 mb-1">
                Farm Name
              </label>
              <input
                id="set-farm"
                type="text"
                value={form.farmName}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, farmName: e.target.value });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="set-location" className="block text-xs font-medium text-slate-600 mb-1">
                Farm Location
              </label>
              <input
                id="set-location"
                type="text"
                value={form.farmLocation}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, farmLocation: e.target.value });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-water" className="block text-xs font-medium text-slate-600 mb-1">
              Water Source & Farm Notes
            </label>
            <input
              id="set-water"
              type="text"
              value={form.waterSource}
              onChange={(e) => {
                setSavedMsg('');
                setForm({ ...form, waterSource: e.target.value });
              }}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43]"
            />
          </div>
        </div>

        <div className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4">
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Notification Preferences</h2>

          <div className="flex flex-col sm:flex-row gap-4">
            <label className="flex items-center gap-2 text-sm text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={form.smsEnabled}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, smsEnabled: e.target.checked });
                }}
                className="rounded border-slate-300 text-[#0D9488]"
              />
              <span>Enable SMS / Phone Notification</span>
            </label>

            <label className="flex items-center gap-2 text-sm text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={form.voiceCallEnabled}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, voiceCallEnabled: e.target.checked });
                }}
                className="rounded border-slate-300 text-[#0D9488]"
              />
              <span>Enable Automated Voice Call Escalation</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label htmlFor="set-wait" className="block text-xs font-medium text-slate-600 mb-1">
                Voice Wait Delay (30–60 sec)
              </label>
              <input
                id="set-wait"
                type="number"
                min={30}
                max={60}
                value={form.escalationWaitSeconds}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, escalationWaitSeconds: Number(e.target.value) });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="set-consec" className="block text-xs font-medium text-slate-600 mb-1">
                Consecutive Readings Check
              </label>
              <input
                id="set-consec"
                type="number"
                min={1}
                max={5}
                value={form.consecutiveReadingsRequired}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, consecutiveReadingsRequired: Number(e.target.value) });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="set-cooldown" className="block text-xs font-medium text-slate-600 mb-1">
                Alert Cooldown (Minutes)
              </label>
              <input
                id="set-cooldown"
                type="number"
                min={1}
                max={120}
                value={form.alertCooldownMinutes}
                onChange={(e) => {
                  setSavedMsg('');
                  setForm({ ...form, alertCooldownMinutes: Number(e.target.value) });
                }}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43]"
              />
            </div>
          </div>
        </div>

        {savedMsg && <p className="text-xs font-semibold text-[#16A34A]">{savedMsg}</p>}

        <button
          type="submit"
          className="h-11 px-6 rounded-md bg-[#0D9488] hover:bg-[#0f766e] text-white text-sm font-semibold transition-colors"
        >
          Save Settings
        </button>
      </form>
    </div>
  );
};
