import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDefaultRanges,
  createInitialAppState,
  PARAMETER_METADATA,
  SENSOR_PARAMETER_KEYS,
} from '../data/aquacultureConfig';
import {
  buildLocalizedVoiceMessage,
  evaluateParameterValue,
  evaluatePondHealth,
  formatSafeRange,
  getRecommendedAction,
} from '../services/pondHealthEngine';
import type {
  ActiveEscalation,
  ActivityLogEntry,
  AlertLogEntry,
  AppStatePayload,
  CallStatus,
  FarmSettings,
  ManualTestRecord,
  PageRoute,
  ParameterKey,
  Pond,
  PondRanges,
  SensorParameterKey,
  SensorReadingSnapshot,
  WorkerContact,
} from '../types/aquaguard';

function makeActivityLog(
  pondId: string,
  pondName: string,
  category: ActivityLogEntry['category'],
  summary: string
): ActivityLogEntry {
  const now = new Date();
  return {
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: now.toISOString(),
    date: now.toISOString().slice(0, 10),
    time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    pondId,
    pondName,
    category,
    summary,
  };
}

const LOCAL_STORAGE_KEY = 'aquaguard_x_persistent_state_v1';

interface AquaGuardContextValue {
  state: AppStatePayload;
  selectedPond: Pond;
  selectedPondId: string;
  setSelectedPondId: (id: string) => void;
  currentPage: PageRoute;
  setCurrentPage: (page: PageRoute) => void;
  activeEscalation: ActiveEscalation | null;
  dismissEscalation: () => void;
  addPond: (input: {
    name: string;
    areaAcres: number;
    shrimpSeedCount: number;
    stockingDate: string;
  }) => Pond;
  updatePond: (
    pondId: string,
    input: {
      name: string;
      areaAcres: number;
      shrimpSeedCount: number;
      stockingDate: string;
    }
  ) => void;
  removePond: (pondId: string) => boolean;
  toggleSensorConnection: (pondId: string) => void;
  submitManualTest: (input: {
    pondId: string;
    testDate: string;
    ammonia: number;
    nitrite: number;
    nitrate: number;
    alkalinity: number;
  }) => ManualTestRecord;
  updatePondRanges: (pondId: string, ranges: PondRanges) => void;
  restoreDefaultRanges: (pondId: string) => void;
  saveContact: (contact: Omit<WorkerContact, 'id'> & { id?: string }) => void;
  deleteContact: (contactId: string) => void;
  updateSettings: (settings: FarmSettings) => void;
  triggerSimulatedEscalation: (
    pondId: string,
    parameter: ParameterKey,
    value: number,
    severity: 'Warning' | 'Critical'
  ) => void;
}

const AquaGuardContext = createContext<AquaGuardContextValue | null>(null);

function loadInitialState(): AppStatePayload {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppStatePayload;
      if (parsed && Array.isArray(parsed.ponds) && parsed.ponds.length > 0 && parsed.settings) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  return createInitialAppState();
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function stepSensorGradually(pond: Pond, nowIso: string): SensorReadingSnapshot {
  const prev = pond.currentSensor;
  // Gentle bounded random-walk drift based on pond's existing trajectory
  const driftDo = (Math.random() - 0.5) * 0.14;
  const driftTemp = (Math.random() - 0.5) * 0.16;
  const driftPh = (Math.random() - 0.5) * 0.04;
  const driftSalinity = (Math.random() - 0.5) * 0.12;
  const driftTurbidity = Math.round((Math.random() - 0.5) * 2);

  return {
    timestamp: nowIso,
    do: Number(clamp(prev.do + driftDo, 1.8, 10.5).toFixed(1)),
    temperature: Number(clamp(prev.temperature + driftTemp, 21.0, 36.5).toFixed(1)),
    ph: Number(clamp(prev.ph + driftPh, 6.6, 9.4).toFixed(2)),
    salinity: Number(clamp(prev.salinity + driftSalinity, 8.0, 34.0).toFixed(1)),
    turbidity: Math.round(clamp(prev.turbidity + driftTurbidity, 10, 85)),
  };
}

export const AquaGuardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppStatePayload>(() => loadInitialState());
  const [selectedPondId, setSelectedPondId] = useState<string>(() => {
    const initial = loadInitialState();
    return initial.settings.defaultPondId || initial.ponds[0].id;
  });
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [activeEscalation, setActiveEscalation] = useState<ActiveEscalation | null>(null);

  // Consecutive reading breach counter & cooldown timestamps: key = `${pondId}:${parameter}`
  const consecutiveBreachesRef = useRef<Record<string, number>>({});
  const lastAlertCooldownRef = useRef<Record<string, number>>({});
  const stateRef = useRef<AppStatePayload>(state);
  stateRef.current = state;

  // Hydrate from Express backend on mount if localStorage had nothing or sync backend
  useEffect(() => {
    let mounted = true;
    const hasLocal = Boolean(window.localStorage.getItem(LOCAL_STORAGE_KEY));
    if (!hasLocal) {
      fetch('/api/state')
        .then((r) => (r.ok ? r.json() : null))
        .then((serverState: AppStatePayload | null) => {
          if (mounted && serverState && Array.isArray(serverState.ponds) && serverState.ponds.length > 0) {
            setState(serverState);
            setSelectedPondId(serverState.settings.defaultPondId || serverState.ponds[0].id);
          }
        })
        .catch(() => {
          // Offline/localStorage fallback active
        });
    }
    return () => {
      mounted = false;
    };
  }, []);

  // Persist to localStorage & debounced sync to Express JSON store
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }

    const timer = window.setTimeout(() => {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      }).catch(() => {
        // Ignore transient network errors
      });
    }, 800);

    return () => window.clearTimeout(timer);
  }, [state]);

  const selectedPond = useMemo(() => {
    return state.ponds.find((p) => p.id === selectedPondId) || state.ponds[0];
  }, [state.ponds, selectedPondId]);

  const dispatchEscalationWorkflow = useCallback(
    (
      pond: Pond,
      parameter: ParameterKey,
      value: number,
      severity: 'Warning' | 'Critical',
      currentContacts: WorkerContact[],
      currentSettings: FarmSettings
    ) => {
      const meta = PARAMETER_METADATA[parameter];
      const range = pond.ranges[parameter];
      const safeRangeText = formatSafeRange(parameter, range);
      const recommendedAction = getRecommendedAction(parameter, value, range, severity);
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      const assignedWorkers = currentContacts.filter((c) => c.assignedPondIds.includes(pond.id));
      const recipients = assignedWorkers.length > 0 ? assignedWorkers : currentContacts.slice(0, 1);

      if (severity === 'Warning') {
        if (!currentSettings.smsEnabled || recipients.length === 0) return;
        const smsLogs: AlertLogEntry[] = recipients.map((w, idx) => ({
          id: `ALT-${Date.now()}-${idx}`,
          pondId: pond.id,
          pondName: pond.name,
          alertType: 'SMS',
          parameter,
          parameterLabel: meta.label,
          value,
          unit: range.unit,
          severity: 'Warning',
          timestamp: now.toISOString(),
          date: dateStr,
          time: timeStr,
          contactName: w.name,
          mobile: w.mobile,
          callStatus: 'SMS Delivered',
          language: currentSettings.language,
          simulated: true,
        }));

        const actLog = makeActivityLog(
          pond.id,
          pond.name,
          'Alert Dispatch',
          `Warning SMS sent for ${meta.label} (${value} ${range.unit}).`
        );

        setState((prev) => ({
          ...prev,
          alertHistory: [...smsLogs, ...prev.alertHistory].slice(0, 200),
          activityLogs: [actLog, ...(prev.activityLogs || [])].slice(0, 250),
        }));
        return;
      }

      // Critical Alert -> Full Escalation Workflow (SMS -> Wait 30-60s -> Automated Voice Call)
      const voiceScript = buildLocalizedVoiceMessage({
        language: currentSettings.language,
        pondName: pond.name,
        parameterLabel: meta.label,
        currentValue: value,
        unit: range.unit,
        safeRangeText,
        recommendedAction,
      });

      const escalationId = `ESC-${Date.now()}`;
      const waitSeconds = Math.max(30, Math.min(60, currentSettings.escalationWaitSeconds || 45));

      const escalation: ActiveEscalation = {
        id: escalationId,
        pondId: pond.id,
        pondName: pond.name,
        parameter,
        parameterLabel: meta.label,
        currentValue: value,
        unit: range.unit,
        safeRangeText,
        recommendedAction,
        language: currentSettings.language,
        startedAt: now.toISOString(),
        step: currentSettings.smsEnabled ? 'sms_sent' : 'waiting_confirmation',
        remainingWaitSeconds: waitSeconds,
        voiceScript,
        workerStatuses: recipients.map((w) => ({
          contactId: w.id,
          contactName: w.name,
          mobile: w.mobile,
          smsStatus: currentSettings.smsEnabled ? 'SMS Delivered' : 'Pending',
          callStatus: 'Waiting',
        })),
        simulated: true,
      };

      setActiveEscalation(escalation);

      // Log initial SMS entries immediately
      if (currentSettings.smsEnabled && recipients.length > 0) {
        const smsEntries: AlertLogEntry[] = recipients.map((w, idx) => ({
          id: `ALT-${Date.now()}-SMS-${idx}`,
          pondId: pond.id,
          pondName: pond.name,
          alertType: 'SMS',
          parameter,
          parameterLabel: meta.label,
          value,
          unit: range.unit,
          severity: 'Critical',
          timestamp: now.toISOString(),
          date: dateStr,
          time: timeStr,
          contactName: w.name,
          mobile: w.mobile,
          callStatus: 'SMS Delivered',
          language: currentSettings.language,
          simulated: true,
          messagePreview: voiceScript,
        }));

        setState((prev) => ({
          ...prev,
          alertHistory: [...smsEntries, ...prev.alertHistory].slice(0, 200),
        }));
      }
    },
    []
  );

  // Escalation timer progression (Wait 30-60s -> Automated Voice Call -> Record Answered/Missed/Unreachable)
  useEffect(() => {
    if (!activeEscalation || activeEscalation.step === 'completed') return;

    const timer = window.setInterval(() => {
      setActiveEscalation((prev) => {
        if (!prev || prev.step === 'completed') return prev;

        if (prev.step === 'sms_sent') {
          return { ...prev, step: 'waiting_confirmation' };
        }

        if (prev.step === 'waiting_confirmation') {
          if (prev.remainingWaitSeconds > 1) {
            return { ...prev, remainingWaitSeconds: prev.remainingWaitSeconds - 1 };
          }
          // Wait finished -> initiate automated voice call
          return {
            ...prev,
            remainingWaitSeconds: 0,
            step: 'voice_calling',
            workerStatuses: prev.workerStatuses.map((ws) => ({
              ...ws,
              callStatus: 'Pending',
            })),
          };
        }

        if (prev.step === 'voice_calling') {
          const outcomes: CallStatus[] = ['Answered', 'Missed', 'Unreachable'];
          const resolvedWorkers = prev.workerStatuses.map((ws, idx) => {
            const picked: CallStatus = idx === 0 ? 'Answered' : outcomes[(idx + Math.floor(Math.random() * 2)) % outcomes.length];
            return { ...ws, callStatus: picked };
          });

          const callNow = new Date();
          const newCallLogs: AlertLogEntry[] = resolvedWorkers.map((ws, idx) => ({
            id: `ALT-${Date.now()}-CALL-${idx}`,
            pondId: prev.pondId,
            pondName: prev.pondName,
            alertType: 'Voice Call',
            parameter: prev.parameter,
            parameterLabel: prev.parameterLabel,
            value: prev.currentValue,
            unit: prev.unit,
            severity: 'Critical',
            timestamp: callNow.toISOString(),
            date: callNow.toISOString().slice(0, 10),
            time: callNow.toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            contactName: ws.contactName,
            mobile: ws.mobile,
            callStatus: ws.callStatus,
            language: prev.language,
            simulated: true,
            messagePreview: prev.voiceScript,
          }));

          setState((sPrev) => ({
            ...sPrev,
            alertHistory: [...newCallLogs, ...sPrev.alertHistory].slice(0, 200),
          }));

          return {
            ...prev,
            step: 'completed',
            workerStatuses: resolvedWorkers,
          };
        }

        return prev;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeEscalation]);

  // Periodic realistic sensor reading updates every 4 seconds
  useEffect(() => {
    const interval = window.setInterval(() => {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const currentSnapshot = stateRef.current;

      const updatedPonds = currentSnapshot.ponds.map((pond) => {
        if (!pond.sensorConnected) return pond;
        const nextSensor = stepSensorGradually(pond, nowIso);
        const updatedPond: Pond = {
          ...pond,
          lastCommunication: nowIso,
          currentSensor: nextSensor,
          sensorHistory: [...pond.sensorHistory.slice(-240), nextSensor],
        };

        // Check thresholds with consecutive reading & cooldown rules
        const reqConsecutive = Math.max(1, currentSnapshot.settings.consecutiveReadingsRequired || 2);
        const cooldownMs = Math.max(1, currentSnapshot.settings.alertCooldownMinutes || 15) * 60000;

        for (const sKey of SENSOR_PARAMETER_KEYS) {
          const breachKey = `${pond.id}:${sKey}`;
          const val = nextSensor[sKey];
          const status = evaluateParameterValue(sKey, val, pond.ranges[sKey]);

          if (status === 'Warning' || status === 'Critical') {
            const count = (consecutiveBreachesRef.current[breachKey] || 0) + 1;
            consecutiveBreachesRef.current[breachKey] = count;

            const lastTriggered = lastAlertCooldownRef.current[breachKey] || 0;
            if (count >= reqConsecutive && nowMs - lastTriggered >= cooldownMs) {
              lastAlertCooldownRef.current[breachKey] = nowMs;
              consecutiveBreachesRef.current[breachKey] = 0;
              dispatchEscalationWorkflow(
                updatedPond,
                sKey,
                val,
                status,
                currentSnapshot.contacts,
                currentSnapshot.settings
              );
            }
          } else {
            consecutiveBreachesRef.current[breachKey] = 0;
          }
        }

        return updatedPond;
      });

      setState((prev) => ({
        ...prev,
        ponds: updatedPonds,
      }));
    }, 4000);

    return () => window.clearInterval(interval);
  }, [dispatchEscalationWorkflow]);

  const addPond = useCallback(
    (input: { name: string; areaAcres: number; shrimpSeedCount: number; stockingDate: string }): Pond => {
      const existingNums = stateRef.current.ponds
        .map((p) => Number(p.id.replace('POND-', '')))
        .filter((n) => !Number.isNaN(n));
      const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
      const padded = String(nextNum).padStart(3, '0');
      const nowIso = new Date().toISOString();

      const initialSensor: SensorReadingSnapshot = {
        timestamp: nowIso,
        do: 6.0,
        temperature: 28.5,
        ph: 8.0,
        salinity: 18.0,
        turbidity: 30,
      };

      const newPond: Pond = {
        id: `POND-${padded}`,
        name: input.name.trim(),
        areaAcres: input.areaAcres,
        shrimpSeedCount: input.shrimpSeedCount,
        stockingDate: input.stockingDate,
        sensorNodeId: `AQX-NODE-P${padded}`,
        sensorConnected: true,
        lastCommunication: nowIso,
        currentSensor: initialSensor,
        sensorHistory: [initialSensor],
        manualTests: [], // Starts with no manual tests -> "Testing Required"
        ranges: createDefaultRanges(),
      };

      const logEntry = makeActivityLog(
        newPond.id,
        newPond.name,
        'Pond Management',
        `Added pond (${input.areaAcres} acres, ${input.shrimpSeedCount.toLocaleString()} seed) with node ${newPond.sensorNodeId}.`
      );

      setState((prev) => ({
        ...prev,
        ponds: [...prev.ponds, newPond],
        activityLogs: [logEntry, ...(prev.activityLogs || [])].slice(0, 250),
      }));
      setSelectedPondId(newPond.id);
      return newPond;
    },
    []
  );

  const updatePond = useCallback(
    (
      pondId: string,
      input: { name: string; areaAcres: number; shrimpSeedCount: number; stockingDate: string }
    ) => {
      setState((prev) => ({
        ...prev,
        ponds: prev.ponds.map((p) =>
          p.id === pondId
            ? {
                ...p,
                name: input.name.trim(),
                areaAcres: input.areaAcres,
                shrimpSeedCount: input.shrimpSeedCount,
                stockingDate: input.stockingDate,
              }
            : p
        ),
      }));
    },
    []
  );

  const removePond = useCallback(
    (pondId: string): boolean => {
      if (stateRef.current.ponds.length <= 1) return false;
      setState((prev) => {
        const remaining = prev.ponds.filter((p) => p.id !== pondId);
        const nextDefault =
          prev.settings.defaultPondId === pondId ? remaining[0].id : prev.settings.defaultPondId;
        return {
          ...prev,
          ponds: remaining,
          contacts: prev.contacts.map((c) => ({
            ...c,
            assignedPondIds: c.assignedPondIds.filter((id) => id !== pondId),
          })),
          settings: {
            ...prev.settings,
            defaultPondId: nextDefault,
          },
        };
      });

      if (selectedPondId === pondId) {
        const fallback = stateRef.current.ponds.find((p) => p.id !== pondId);
        if (fallback) setSelectedPondId(fallback.id);
      }
      return true;
    },
    [selectedPondId]
  );

  const toggleSensorConnection = useCallback((pondId: string) => {
    setState((prev) => {
      const target = prev.ponds.find((p) => p.id === pondId);
      const nextConnected = target ? !target.sensorConnected : true;
      const logEntry = target
        ? makeActivityLog(
            target.id,
            target.name,
            'Sensor Node',
            `Sensor node ${target.sensorNodeId} ${nextConnected ? 'reconnected' : 'disconnected'}.`
          )
        : null;

      return {
        ...prev,
        ponds: prev.ponds.map((p) =>
          p.id === pondId
            ? {
                ...p,
                sensorConnected: !p.sensorConnected,
                lastCommunication: !p.sensorConnected ? new Date().toISOString() : p.lastCommunication,
              }
            : p
        ),
        activityLogs: logEntry
          ? [logEntry, ...(prev.activityLogs || [])].slice(0, 250)
          : prev.activityLogs,
      };
    });
  }, []);

  const submitManualTest = useCallback(
    (input: {
      pondId: string;
      testDate: string;
      ammonia: number;
      nitrite: number;
      nitrate: number;
      alkalinity: number;
    }): ManualTestRecord => {
      const record: ManualTestRecord = {
        id: `MT-${Date.now()}`,
        pondId: input.pondId,
        testDate: input.testDate,
        submittedAt: new Date().toISOString(),
        ammonia: input.ammonia,
        nitrite: input.nitrite,
        nitrate: input.nitrate,
        alkalinity: input.alkalinity,
      };

      const targetPond = stateRef.current.ponds.find((p) => p.id === input.pondId);

      const logEntry = targetPond
        ? makeActivityLog(
            targetPond.id,
            targetPond.name,
            'Manual Test',
            `Submitted manual water test for ${input.testDate} (Ammonia ${input.ammonia} mg/L, Nitrite ${input.nitrite} mg/L, Nitrate ${input.nitrate} mg/L, Alkalinity ${input.alkalinity} mg/L).`
          )
        : null;

      setState((prev) => ({
        ...prev,
        ponds: prev.ponds.map((p) =>
          p.id === input.pondId ? { ...p, manualTests: [record, ...p.manualTests] } : p
        ),
        activityLogs: logEntry
          ? [logEntry, ...(prev.activityLogs || [])].slice(0, 250)
          : prev.activityLogs,
      }));

      // Check manual parameter thresholds immediately on submission
      if (targetPond) {
        const manualChecks: { key: 'ammonia' | 'nitrite' | 'nitrate' | 'alkalinity'; val: number }[] = [
          { key: 'ammonia', val: input.ammonia },
          { key: 'nitrite', val: input.nitrite },
          { key: 'nitrate', val: input.nitrate },
          { key: 'alkalinity', val: input.alkalinity },
        ];

        for (const item of manualChecks) {
          const st = evaluateParameterValue(item.key, item.val, targetPond.ranges[item.key]);
          if (st === 'Critical' || st === 'Warning') {
            dispatchEscalationWorkflow(
              targetPond,
              item.key,
              item.val,
              st,
              stateRef.current.contacts,
              stateRef.current.settings
            );
            if (st === 'Critical') break;
          }
        }
      }

      return record;
    },
    [dispatchEscalationWorkflow]
  );

  const updatePondRanges = useCallback((pondId: string, ranges: PondRanges) => {
    setState((prev) => {
      const target = prev.ponds.find((p) => p.id === pondId);
      const logEntry = target
        ? makeActivityLog(target.id, target.name, 'Range Config', 'Updated custom parameter alert ranges.')
        : null;
      return {
        ...prev,
        ponds: prev.ponds.map((p) => (p.id === pondId ? { ...p, ranges } : p)),
        activityLogs: logEntry
          ? [logEntry, ...(prev.activityLogs || [])].slice(0, 250)
          : prev.activityLogs,
      };
    });
  }, []);

  const restoreDefaultRanges = useCallback((pondId: string) => {
    const defaults = createDefaultRanges();
    setState((prev) => {
      const target = prev.ponds.find((p) => p.id === pondId);
      const logEntry = target
        ? makeActivityLog(target.id, target.name, 'Range Config', 'Restored default parameter ranges.')
        : null;
      return {
        ...prev,
        ponds: prev.ponds.map((p) => (p.id === pondId ? { ...p, ranges: defaults } : p)),
        activityLogs: logEntry
          ? [logEntry, ...(prev.activityLogs || [])].slice(0, 250)
          : prev.activityLogs,
      };
    });
  }, []);

  const saveContact = useCallback((contact: Omit<WorkerContact, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (contact.id) {
        return {
          ...prev,
          contacts: prev.contacts.map((c) =>
            c.id === contact.id ? ({ ...c, ...contact, id: contact.id } as WorkerContact) : c
          ),
        };
      }
      const newContact: WorkerContact = {
        ...contact,
        id: `WRK-${Date.now()}`,
      };
      return {
        ...prev,
        contacts: [...prev.contacts, newContact],
      };
    });
  }, []);

  const deleteContact = useCallback((contactId: string) => {
    setState((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== contactId),
    }));
  }, []);

  const updateSettings = useCallback((settings: FarmSettings) => {
    setState((prev) => ({
      ...prev,
      settings,
    }));
  }, []);

  const triggerSimulatedEscalation = useCallback(
    (pondId: string, parameter: ParameterKey, value: number, severity: 'Warning' | 'Critical') => {
      const pond = stateRef.current.ponds.find((p) => p.id === pondId);
      if (!pond) return;
      dispatchEscalationWorkflow(
        pond,
        parameter,
        value,
        severity,
        stateRef.current.contacts,
        stateRef.current.settings
      );
    },
    [dispatchEscalationWorkflow]
  );

  const dismissEscalation = useCallback(() => {
    setActiveEscalation(null);
  }, []);

  const value: AquaGuardContextValue = {
    state,
    selectedPond,
    selectedPondId: selectedPond.id,
    setSelectedPondId,
    currentPage,
    setCurrentPage,
    activeEscalation,
    dismissEscalation,
    addPond,
    updatePond,
    removePond,
    toggleSensorConnection,
    submitManualTest,
    updatePondRanges,
    restoreDefaultRanges,
    saveContact,
    deleteContact,
    updateSettings,
    triggerSimulatedEscalation,
  };

  return <AquaGuardContext.Provider value={value}>{children}</AquaGuardContext.Provider>;
};

export function useAquaGuard(): AquaGuardContextValue {
  const ctx = useContext(AquaGuardContext);
  if (!ctx) {
    throw new Error('useAquaGuard must be used inside AquaGuardProvider');
  }
  return ctx;
}

export function useAllPondSummaries() {
  const { state } = useAquaGuard();
  return useMemo(() => {
    let healthy = 0;
    let warning = 0;
    let critical = 0;
    for (const pond of state.ponds) {
      const evaluation = evaluatePondHealth(pond);
      if (evaluation.status === 'Healthy') healthy++;
      else if (evaluation.status === 'Warning') warning++;
      else critical++;
    }
    return {
      total: state.ponds.length,
      healthy,
      warning,
      critical,
    };
  }, [state.ponds]);
}

export function getSensorUnit(key: SensorParameterKey): string {
  return PARAMETER_METADATA[key].unit;
}
