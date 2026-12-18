import React, { useMemo, useState } from 'react';
import { PhoneCall, Plus, Trash2, Edit2 } from 'lucide-react';
import { PARAMETER_METADATA, PARAMETER_ORDER } from '../../data/aquacultureConfig';
import { useAquaGuard } from '../../context/AquaGuardContext';
import { buildLocalizedVoiceMessage, formatSafeRange, getRecommendedAction } from '../../services/pondHealthEngine';
import type { AlertLanguage, ParameterKey, WorkerContact } from '../../types/aquaguard';

export const AlertCallsPage: React.FC = () => {
  const {
    state,
    selectedPond,
    saveContact,
    deleteContact,
    activeEscalation,
    triggerSimulatedEscalation,
    updateSettings,
  } = useAquaGuard();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [role, setRole] = useState('');
  const [assignedPondIds, setAssignedPondIds] = useState<string[]>([selectedPond.id]);
  const [formError, setFormError] = useState('');

  const [simPondId, setSimPondId] = useState<string>(selectedPond.id);
  const [simParam, setSimParam] = useState<ParameterKey>('do');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setMobile('');
    setRole('');
    setAssignedPondIds([selectedPond.id]);
    setFormError('');
  };

  const handleEdit = (contact: WorkerContact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setMobile(contact.mobile);
    setRole(contact.role || '');
    setAssignedPondIds(contact.assignedPondIds);
    setFormError('');
  };

  const toggleAssignedPond = (pondId: string) => {
    setAssignedPondIds((prev) =>
      prev.includes(pondId) ? prev.filter((id) => id !== pondId) : [...prev, pondId]
    );
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim() || !mobile.trim()) {
      setFormError('Worker name and mobile number are required.');
      return;
    }
    if (assignedPondIds.length === 0) {
      setFormError('Select at least one pond for notifications.');
      return;
    }
    saveContact({
      id: editingId || undefined,
      name: name.trim(),
      mobile: mobile.trim(),
      role: role.trim() || 'Pond Operator',
      assignedPondIds,
    });
    resetForm();
  };

  const simPond = state.ponds.find((p) => p.id === simPondId) || selectedPond;
  const simMeta = PARAMETER_METADATA[simParam];
  const simRange = simPond.ranges[simParam];
  const simCriticalVal =
    simParam === 'do'
      ? simRange.criticalLow
      : simParam === 'alkalinity'
        ? simRange.criticalLow
        : simRange.criticalHigh;

  const previewScript = useMemo(() => {
    if (activeEscalation) return activeEscalation.voiceScript;
    return buildLocalizedVoiceMessage({
      language: state.settings.language,
      pondName: simPond.name,
      parameterLabel: simMeta.label,
      currentValue: simCriticalVal,
      unit: simRange.unit,
      safeRangeText: formatSafeRange(simParam, simRange),
      recommendedAction: getRecommendedAction(simParam, simCriticalVal, simRange, 'Critical'),
    });
  }, [activeEscalation, state.settings.language, simPond.name, simMeta.label, simCriticalVal, simRange, simParam]);

  const handleTriggerSimulation = () => {
    triggerSimulatedEscalation(simPond.id, simParam, simCriticalVal, 'Critical');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="pb-4 sm:pb-5 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">Alert Calls</h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
            Manage worker notification contacts and automated SMS-to-voice emergency call escalation.
          </p>
        </div>

        <div className="w-full md:w-56">
          <label htmlFor="voice-lang" className="block text-xs font-medium text-slate-600 mb-1">
            Voice Alert Language
          </label>
          <select
            id="voice-lang"
            value={state.settings.language}
            onChange={(e) =>
              updateSettings({ ...state.settings, language: e.target.value as AlertLanguage })
            }
            className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-medium text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          >
            <option value="English">English</option>
            <option value="Telugu">Telugu</option>
            <option value="Hindi">Hindi</option>
          </select>
        </div>
      </div>

      {/* Telephony Provider Notice */}
      <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl text-[11px] sm:text-xs text-slate-700">
        <span className="font-semibold text-[#102A43]">Telephony Integration Status:</span> Real
        automated phone calls and SMS require a connected telephony provider (such as Twilio or
        Exotel). Until configured, all call dispatch events below are clearly marked as{' '}
        <span className="font-semibold">Simulated</span>.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Add / Edit Contact Form */}
        <form
          onSubmit={handleContactSubmit}
          className="lg:col-span-5 p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4"
        >
          <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">
            {editingId ? 'Edit Worker Contact' : 'Add Worker Contact'}
          </h2>

          <div>
            <label htmlFor="worker-name" className="block text-xs font-medium text-slate-600 mb-1">
              Worker Name
            </label>
            <input
              id="worker-name"
              type="text"
              placeholder="e.g. Venkat Rao"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <label htmlFor="worker-mobile" className="block text-xs font-medium text-slate-600 mb-1">
              Mobile Number
            </label>
            <input
              id="worker-mobile"
              type="tel"
              placeholder="e.g. +91 98480 12345"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono-num text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <label htmlFor="worker-role" className="block text-xs font-medium text-slate-600 mb-1">
              Role (Optional)
            </label>
            <input
              id="worker-role"
              type="text"
              placeholder="e.g. Pond Operator"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Assigned Ponds for Alerts
            </span>
            <div className="space-y-1.5 max-h-40 overflow-y-auto border border-slate-200 rounded-md p-2.5">
              {state.ponds.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm text-[#102A43] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignedPondIds.includes(p.id)}
                    onChange={() => toggleAssignedPond(p.id)}
                    className="rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                  />
                  <span>{p.name}</span>
                </label>
              ))}
            </div>
          </div>

          {formError && <p className="text-xs font-medium text-[#DC2626]">{formError}</p>}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 h-10 px-4 rounded-md bg-[#0D9488] hover:bg-[#0f766e] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Update Contact' : 'Add Contact'}</span>
            </button>
            {editingId && (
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

        {/* Registered Contacts & Escalation Workflow */}
        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">Registered Workers</h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {state.contacts.length} contacts
              </span>
            </div>

            {state.contacts.length === 0 ? (
              <div className="p-5 sm:p-6 text-xs sm:text-sm text-slate-500 text-center">
                No worker contacts configured. Add a contact to receive critical pond alerts.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {state.contacts.map((contact) => {
                  const pondNames = state.ponds
                    .filter((p) => contact.assignedPondIds.includes(p.id))
                    .map((p) => p.name);
                  return (
                    <div
                      key={contact.id}
                      className="px-3.5 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#102A43]">
                          {contact.name}{' '}
                          {contact.role && (
                            <span className="text-xs font-normal text-slate-500">
                              · {contact.role}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono-num text-slate-600 mt-0.5">
                          {contact.mobile}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          Ponds: {pondNames.length > 0 ? pondNames.join(', ') : 'None assigned'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEdit(contact)}
                          className="p-2 rounded border border-slate-200 text-slate-600 hover:text-[#102A43] hover:bg-slate-50"
                          aria-label={`Edit ${contact.name}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteContact(contact.id)}
                          className="p-2 rounded border border-slate-200 text-slate-600 hover:text-[#DC2626] hover:bg-red-50"
                          aria-label={`Remove ${contact.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Escalation Simulation & Voice Script Preview */}
          <div className="p-3.5 sm:p-5 bg-white border border-slate-200 rounded-xl space-y-3.5 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-[#102A43]">
                  Automated Call Escalation Workflow (Simulated)
                </h2>
                <p className="text-xs text-slate-500">
                  Sequence: Alert generated → SMS dispatched → Wait{' '}
                  {state.settings.escalationWaitSeconds}s → Automated voice call in{' '}
                  {state.settings.language}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="sim-pond" className="block text-xs font-medium text-slate-600 mb-1">
                  Target Pond
                </label>
                <select
                  id="sim-pond"
                  value={simPond.id}
                  onChange={(e) => setSimPondId(e.target.value)}
                  className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-[#102A43]"
                >
                  {state.ponds.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sim-param" className="block text-xs font-medium text-slate-600 mb-1">
                  Critical Parameter
                </label>
                <select
                  id="sim-param"
                  value={simParam}
                  onChange={(e) => setSimParam(e.target.value as ParameterKey)}
                  className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-[#102A43]"
                >
                  {PARAMETER_ORDER.map((k) => (
                    <option key={k} value={k}>
                      {PARAMETER_METADATA[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleTriggerSimulation}
                  className="w-full h-9 px-3 rounded-md bg-[#102A43] hover:bg-[#1a3c5e] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Run Simulated Escalation</span>
                </button>
              </div>
            </div>

            {/* Active Escalation Status Table */}
            {activeEscalation && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#DC2626]">
                    Simulated Escalation Active — {activeEscalation.pondName}
                  </span>
                  <span className="font-mono-num font-semibold text-[#102A43]">
                    {activeEscalation.step === 'waiting_confirmation'
                      ? `Voice call starts in ${activeEscalation.remainingWaitSeconds}s`
                      : activeEscalation.step === 'voice_calling'
                        ? 'Dialing assigned workers...'
                        : 'Call sequence finished'}
                  </span>
                </div>

                <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded">
                  {activeEscalation.workerStatuses.map((ws) => (
                    <div
                      key={ws.contactId}
                      className="px-3 py-2 flex items-center justify-between text-xs gap-2"
                    >
                      <div>
                        <span className="font-semibold text-[#102A43]">{ws.contactName}</span>{' '}
                        <span className="font-mono-num text-slate-500">({ws.mobile})</span>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-[#16A34A] font-medium">{ws.smsStatus}</span>
                        <span
                          className={`font-semibold ${
                            ws.callStatus === 'Answered'
                              ? 'text-[#16A34A]'
                              : ws.callStatus === 'Missed' || ws.callStatus === 'Unreachable'
                                ? 'text-[#DC2626]'
                                : 'text-slate-600'
                          }`}
                        >
                          Call: {ws.callStatus} (Simulated)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Voice Script Preview */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
              <div className="text-xs font-semibold text-[#102A43] mb-1">
                Automated Voice Message Script ({state.settings.language})
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{previewScript}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
