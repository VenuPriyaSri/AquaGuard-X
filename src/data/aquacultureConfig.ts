import type {
  ActivityLogEntry,
  AlertLogEntry,
  AppStatePayload,
  FarmSettings,
  ManualTestRecord,
  ParameterKey,
  ParameterMetadata,
  Pond,
  PondRanges,
  SensorReadingSnapshot,
  WorkerContact,
} from '../types/aquaguard';

export const PARAMETER_ORDER: ParameterKey[] = [
  'do',
  'temperature',
  'ph',
  'salinity',
  'turbidity',
  'ammonia',
  'nitrite',
  'nitrate',
  'alkalinity',
];

export const SENSOR_PARAMETER_KEYS: ('do' | 'temperature' | 'ph' | 'salinity' | 'turbidity')[] = [
  'do',
  'temperature',
  'ph',
  'salinity',
  'turbidity',
];

export const MANUAL_PARAMETER_KEYS: ('ammonia' | 'nitrite' | 'nitrate' | 'alkalinity')[] = [
  'ammonia',
  'nitrite',
  'nitrate',
  'alkalinity',
];

export const PARAMETER_METADATA: Record<ParameterKey, ParameterMetadata> = {
  do: {
    key: 'do',
    label: 'Dissolved Oxygen (DO)',
    shortLabel: 'DO',
    unit: 'mg/L',
    source: 'Sensor',
    sensorName: 'DO Probe',
    decimals: 1,
    step: 0.1,
    chartColor: '#0D9488',
    scaleMin: 0,
    scaleMax: 12,
  },
  temperature: {
    key: 'temperature',
    label: 'Temperature',
    shortLabel: 'Temp',
    unit: '°C',
    source: 'Sensor',
    sensorName: 'Temperature Sensor',
    decimals: 1,
    step: 0.1,
    chartColor: '#102A43',
    scaleMin: 18,
    scaleMax: 40,
  },
  ph: {
    key: 'ph',
    label: 'pH',
    shortLabel: 'pH',
    unit: 'pH',
    source: 'Sensor',
    sensorName: 'pH Sensor',
    decimals: 2,
    step: 0.05,
    chartColor: '#2563EB',
    scaleMin: 5.5,
    scaleMax: 10.0,
  },
  salinity: {
    key: 'salinity',
    label: 'Salinity',
    shortLabel: 'Salinity',
    unit: 'ppt',
    source: 'Sensor',
    sensorName: 'Salinity Sensor',
    decimals: 1,
    step: 0.1,
    chartColor: '#7C3AED',
    scaleMin: 0,
    scaleMax: 40,
  },
  turbidity: {
    key: 'turbidity',
    label: 'Turbidity',
    shortLabel: 'Turbidity',
    unit: 'NTU',
    source: 'Sensor',
    sensorName: 'Turbidity Sensor',
    decimals: 0,
    step: 1,
    chartColor: '#D97706',
    scaleMin: 0,
    scaleMax: 100,
  },
  ammonia: {
    key: 'ammonia',
    label: 'Ammonia',
    shortLabel: 'Ammonia',
    unit: 'mg/L',
    source: 'Manual',
    decimals: 2,
    step: 0.01,
    chartColor: '#DC2626',
    scaleMin: 0,
    scaleMax: 1.0,
  },
  nitrite: {
    key: 'nitrite',
    label: 'Nitrite',
    shortLabel: 'Nitrite',
    unit: 'mg/L',
    source: 'Manual',
    decimals: 2,
    step: 0.01,
    chartColor: '#EA580C',
    scaleMin: 0,
    scaleMax: 1.5,
  },
  nitrate: {
    key: 'nitrate',
    label: 'Nitrate',
    shortLabel: 'Nitrate',
    unit: 'mg/L',
    source: 'Manual',
    decimals: 1,
    step: 0.5,
    chartColor: '#059669',
    scaleMin: 0,
    scaleMax: 80,
  },
  alkalinity: {
    key: 'alkalinity',
    label: 'Alkalinity',
    shortLabel: 'Alkalinity',
    unit: 'mg/L',
    source: 'Manual',
    decimals: 0,
    step: 1,
    chartColor: '#475569',
    scaleMin: 40,
    scaleMax: 240,
  },
};

export function createDefaultRanges(): PondRanges {
  return {
    do: {
      min: 4.5,
      max: 8.5,
      warningLow: 4.0,
      warningHigh: 9.5,
      criticalLow: 3.2,
      criticalHigh: 11.0,
      unit: 'mg/L',
    },
    temperature: {
      min: 26.0,
      max: 31.5,
      warningLow: 24.0,
      warningHigh: 33.0,
      criticalLow: 21.0,
      criticalHigh: 34.0,
      unit: '°C',
    },
    ph: {
      min: 7.5,
      max: 8.5,
      warningLow: 7.2,
      warningHigh: 8.8,
      criticalLow: 6.8,
      criticalHigh: 9.2,
      unit: 'pH',
    },
    salinity: {
      min: 14.0,
      max: 25.0,
      warningLow: 11.0,
      warningHigh: 29.0,
      criticalLow: 8.0,
      criticalHigh: 34.0,
      unit: 'ppt',
    },
    turbidity: {
      min: 20,
      max: 45,
      warningLow: 15,
      warningHigh: 60,
      criticalLow: 10,
      criticalHigh: 80,
      unit: 'NTU',
    },
    ammonia: {
      min: 0.0,
      max: 0.1,
      warningLow: 0.0,
      warningHigh: 0.25,
      criticalLow: 0.0,
      criticalHigh: 0.5,
      unit: 'mg/L',
    },
    nitrite: {
      min: 0.0,
      max: 0.25,
      warningLow: 0.0,
      warningHigh: 0.5,
      criticalLow: 0.0,
      criticalHigh: 1.0,
      unit: 'mg/L',
    },
    nitrate: {
      min: 0.0,
      max: 25.0,
      warningLow: 0.0,
      warningHigh: 40.0,
      criticalLow: 0.0,
      criticalHigh: 60.0,
      unit: 'mg/L',
    },
    alkalinity: {
      min: 100,
      max: 160,
      warningLow: 85,
      warningHigh: 185,
      criticalLow: 65,
      criticalHigh: 215,
      unit: 'mg/L',
    },
  };
}

function buildPondHistory(
  base: { do: number; temperature: number; ph: number; salinity: number; turbidity: number },
  seedOffset: number,
  nowMs: number
): SensorReadingSnapshot[] {
  const history: SensorReadingSnapshot[] = [];
  // 30 days of 6-hour points (120 points) + last 24h at 1-hour intervals (24 points)
  for (let day = 30; day >= 2; day--) {
    for (let hourBlock = 0; hourBlock < 24; hourBlock += 6) {
      const ts = new Date(nowMs - day * 86400000 + hourBlock * 3600000);
      const diurnal = Math.sin(((hourBlock - 6) / 24) * Math.PI * 2);
      const slowDrift = Math.sin((day + seedOffset) * 0.45);
      history.push({
        timestamp: ts.toISOString(),
        do: Number(Math.max(2.2, base.do + diurnal * 0.55 + slowDrift * 0.25).toFixed(1)),
        temperature: Number((base.temperature + diurnal * 1.1 + slowDrift * 0.4).toFixed(1)),
        ph: Number((base.ph + diurnal * 0.14 + slowDrift * 0.05).toFixed(2)),
        salinity: Number((base.salinity + slowDrift * 0.4).toFixed(1)),
        turbidity: Math.round(Math.max(12, base.turbidity + slowDrift * 4 + diurnal * 2)),
      });
    }
  }

  // Last 24 hours hourly
  for (let h = 23; h >= 0; h--) {
    const ts = new Date(nowMs - h * 3600000);
    const hourOfDay = ts.getHours();
    const diurnal = Math.sin(((hourOfDay - 6) / 24) * Math.PI * 2);
    const trendFactor = (24 - h) / 24;
    history.push({
      timestamp: ts.toISOString(),
      do: Number(Math.max(2.1, base.do + diurnal * 0.35 * (1 - trendFactor * 0.4)).toFixed(1)),
      temperature: Number((base.temperature + diurnal * 0.7 * (1 - trendFactor * 0.3)).toFixed(1)),
      ph: Number((base.ph + diurnal * 0.08).toFixed(2)),
      salinity: Number((base.salinity + Math.sin(h + seedOffset) * 0.15).toFixed(1)),
      turbidity: Math.round(Math.max(12, base.turbidity + Math.cos(h + seedOffset) * 2)),
    });
  }

  return history;
}

export function createInitialAppState(): AppStatePayload {
  const now = Date.now();
  const isoNow = new Date(now).toISOString();

  const pond1Base = { do: 6.2, temperature: 28.9, ph: 8.0, salinity: 18.5, turbidity: 31 };
  const pond2Base = { do: 4.1, temperature: 31.8, ph: 8.6, salinity: 22.0, turbidity: 48 };
  const pond3Base = { do: 2.9, temperature: 34.3, ph: 7.4, salinity: 16.5, turbidity: 64 };

  const pond1History = buildPondHistory(pond1Base, 1, now);
  const pond2History = buildPondHistory(pond2Base, 2, now);
  const pond3History = buildPondHistory(pond3Base, 3, now);

  const pond1Manual: ManualTestRecord[] = [
    {
      id: 'MT-P1-1',
      pondId: 'POND-001',
      testDate: new Date(now - 7 * 86400000).toISOString().slice(0, 10),
      submittedAt: new Date(now - 7 * 86400000).toISOString(),
      ammonia: 0.06,
      nitrite: 0.12,
      nitrate: 14.0,
      alkalinity: 122,
    },
    {
      id: 'MT-P1-2',
      pondId: 'POND-001',
      testDate: new Date(now - 1 * 86400000).toISOString().slice(0, 10),
      submittedAt: new Date(now - 1 * 86400000).toISOString(),
      ammonia: 0.04,
      nitrite: 0.09,
      nitrate: 12.5,
      alkalinity: 128,
    },
  ];

  const pond2Manual: ManualTestRecord[] = [
    {
      id: 'MT-P2-1',
      pondId: 'POND-002',
      testDate: new Date(now - 5 * 86400000).toISOString().slice(0, 10),
      submittedAt: new Date(now - 5 * 86400000).toISOString(),
      ammonia: 0.14,
      nitrite: 0.22,
      nitrate: 18.0,
      alkalinity: 112,
    },
    {
      id: 'MT-P2-2',
      pondId: 'POND-002',
      testDate: new Date(now - 1 * 86400000).toISOString().slice(0, 10),
      submittedAt: new Date(now - 1 * 86400000).toISOString(),
      ammonia: 0.28,
      nitrite: 0.38,
      nitrate: 22.0,
      alkalinity: 108,
    },
  ];

  const pond3Manual: ManualTestRecord[] = [
    {
      id: 'MT-P3-1',
      pondId: 'POND-003',
      testDate: new Date(now - 2 * 86400000).toISOString().slice(0, 10),
      submittedAt: new Date(now - 2 * 86400000).toISOString(),
      ammonia: 0.32,
      nitrite: 0.65,
      nitrate: 31.0,
      alkalinity: 92,
    },
  ];

  const ponds: Pond[] = [
    {
      id: 'POND-001',
      name: 'Pond A1 — East Block',
      areaAcres: 2.5,
      shrimpSeedCount: 250000,
      stockingDate: new Date(now - 42 * 86400000).toISOString().slice(0, 10),
      sensorNodeId: 'AQX-NODE-P01',
      sensorConnected: true,
      lastCommunication: isoNow,
      currentSensor: { timestamp: isoNow, ...pond1Base },
      sensorHistory: pond1History,
      manualTests: pond1Manual,
      ranges: createDefaultRanges(),
    },
    {
      id: 'POND-002',
      name: 'Pond B2 — Creek Side',
      areaAcres: 3.0,
      shrimpSeedCount: 300000,
      stockingDate: new Date(now - 56 * 86400000).toISOString().slice(0, 10),
      sensorNodeId: 'AQX-NODE-P02',
      sensorConnected: true,
      lastCommunication: isoNow,
      currentSensor: { timestamp: isoNow, ...pond2Base },
      sensorHistory: pond2History,
      manualTests: pond2Manual,
      ranges: createDefaultRanges(),
    },
    {
      id: 'POND-003',
      name: 'Pond C3 — South Basin',
      areaAcres: 1.8,
      shrimpSeedCount: 180000,
      stockingDate: new Date(now - 68 * 86400000).toISOString().slice(0, 10),
      sensorNodeId: 'AQX-NODE-P03',
      sensorConnected: true,
      lastCommunication: isoNow,
      currentSensor: { timestamp: isoNow, ...pond3Base },
      sensorHistory: pond3History,
      manualTests: pond3Manual,
      ranges: createDefaultRanges(),
    },
  ];

  const contacts: WorkerContact[] = [
    {
      id: 'WRK-001',
      name: 'Ramesh Naidu',
      mobile: '+91 98480 23145',
      assignedPondIds: ['POND-001', 'POND-002', 'POND-003'],
      role: 'Farm Supervisor',
    },
    {
      id: 'WRK-002',
      name: 'Suresh Babu',
      mobile: '+91 99124 67810',
      assignedPondIds: ['POND-001', 'POND-003'],
      role: 'Night Aeration Operator',
    },
    {
      id: 'WRK-003',
      name: 'Kiran Kumar',
      mobile: '+91 94401 55209',
      assignedPondIds: ['POND-002', 'POND-003'],
      role: 'Water Quality Technician',
    },
  ];

  const formatAlertDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const formatAlertTime = (ms: number) =>
    new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const alertHistory: AlertLogEntry[] = [
    {
      id: 'ALT-1006',
      pondId: 'POND-003',
      pondName: 'Pond C3 — South Basin',
      alertType: 'Voice Call',
      parameter: 'do',
      parameterLabel: 'Dissolved Oxygen (DO)',
      value: 2.9,
      unit: 'mg/L',
      severity: 'Critical',
      timestamp: new Date(now - 18 * 60000).toISOString(),
      date: formatAlertDate(now - 18 * 60000),
      time: formatAlertTime(now - 18 * 60000),
      contactName: 'Ramesh Naidu',
      mobile: '+91 98480 23145',
      callStatus: 'Answered',
      language: 'Telugu',
      simulated: true,
    },
    {
      id: 'ALT-1005',
      pondId: 'POND-003',
      pondName: 'Pond C3 — South Basin',
      alertType: 'Voice Call',
      parameter: 'do',
      parameterLabel: 'Dissolved Oxygen (DO)',
      value: 2.9,
      unit: 'mg/L',
      severity: 'Critical',
      timestamp: new Date(now - 18 * 60000).toISOString(),
      date: formatAlertDate(now - 18 * 60000),
      time: formatAlertTime(now - 18 * 60000),
      contactName: 'Suresh Babu',
      mobile: '+91 99124 67810',
      callStatus: 'Missed',
      language: 'Telugu',
      simulated: true,
    },
    {
      id: 'ALT-1004',
      pondId: 'POND-003',
      pondName: 'Pond C3 — South Basin',
      alertType: 'Voice Call',
      parameter: 'temperature',
      parameterLabel: 'Temperature',
      value: 34.3,
      unit: '°C',
      severity: 'Critical',
      timestamp: new Date(now - 95 * 60000).toISOString(),
      date: formatAlertDate(now - 95 * 60000),
      time: formatAlertTime(now - 95 * 60000),
      contactName: 'Kiran Kumar',
      mobile: '+91 94401 55209',
      callStatus: 'Unreachable',
      language: 'Telugu',
      simulated: true,
    },
    {
      id: 'ALT-1003',
      pondId: 'POND-002',
      pondName: 'Pond B2 — Creek Side',
      alertType: 'SMS',
      parameter: 'ammonia',
      parameterLabel: 'Ammonia',
      value: 0.28,
      unit: 'mg/L',
      severity: 'Warning',
      timestamp: new Date(now - 6 * 3600000).toISOString(),
      date: formatAlertDate(now - 6 * 3600000),
      time: formatAlertTime(now - 6 * 3600000),
      contactName: 'Kiran Kumar',
      mobile: '+91 94401 55209',
      callStatus: 'SMS Delivered',
      language: 'Telugu',
      simulated: true,
    },
    {
      id: 'ALT-1002',
      pondId: 'POND-002',
      pondName: 'Pond B2 — Creek Side',
      alertType: 'SMS',
      parameter: 'do',
      parameterLabel: 'Dissolved Oxygen (DO)',
      value: 4.0,
      unit: 'mg/L',
      severity: 'Warning',
      timestamp: new Date(now - 14 * 3600000).toISOString(),
      date: formatAlertDate(now - 14 * 3600000),
      time: formatAlertTime(now - 14 * 3600000),
      contactName: 'Ramesh Naidu',
      mobile: '+91 98480 23145',
      callStatus: 'SMS Delivered',
      language: 'Telugu',
      simulated: true,
    },
    {
      id: 'ALT-1001',
      pondId: 'POND-001',
      pondName: 'Pond A1 — East Block',
      alertType: 'Voice Call',
      parameter: 'ph',
      parameterLabel: 'pH',
      value: 9.3,
      unit: 'pH',
      severity: 'Critical',
      timestamp: new Date(now - 38 * 3600000).toISOString(),
      date: formatAlertDate(now - 38 * 3600000),
      time: formatAlertTime(now - 38 * 3600000),
      contactName: 'Suresh Babu',
      mobile: '+91 99124 67810',
      callStatus: 'Answered',
      language: 'Telugu',
      simulated: true,
    },
  ];

  const settings: FarmSettings = {
    language: 'English',
    farmerName: 'Srinivas Rao',
    companyName: 'Coastal Aqua Farms Pvt. Ltd.',
    farmName: 'Kakinada North Shrimp Cluster',
    farmLocation: 'East Godavari District, Andhra Pradesh',
    waterSource: 'Tidal Brackish Creek + Settling Reservoir',
    registeredMobile: '+91 98480 23145',
    smsEnabled: true,
    voiceCallEnabled: true,
    escalationWaitSeconds: 45,
    consecutiveReadingsRequired: 2,
    alertCooldownMinutes: 15,
    defaultPondId: 'POND-001',
  };

  const activityLogs: ActivityLogEntry[] = [
    {
      id: 'LOG-1004',
      timestamp: new Date(now - 18 * 60000).toISOString(),
      date: formatAlertDate(now - 18 * 60000),
      time: formatAlertTime(now - 18 * 60000),
      pondId: 'POND-003',
      pondName: 'Pond C3 — South Basin',
      category: 'Alert Dispatch',
      summary: 'Critical DO (2.9 mg/L) escalation initiated; Ramesh Naidu answered simulated voice alert.',
    },
    {
      id: 'LOG-1003',
      timestamp: new Date(now - 24 * 3600000).toISOString(),
      date: formatAlertDate(now - 24 * 3600000),
      time: formatAlertTime(now - 24 * 3600000),
      pondId: 'POND-001',
      pondName: 'Pond A1 — East Block',
      category: 'Manual Test',
      summary: 'Saved manual water test (Ammonia 0.04 mg/L, Nitrite 0.09 mg/L, Nitrate 12.5 mg/L, Alkalinity 128 mg/L).',
    },
    {
      id: 'LOG-1002',
      timestamp: new Date(now - 24 * 3600000).toISOString(),
      date: formatAlertDate(now - 24 * 3600000),
      time: formatAlertTime(now - 24 * 3600000),
      pondId: 'POND-002',
      pondName: 'Pond B2 — Creek Side',
      category: 'Manual Test',
      summary: 'Saved manual water test (Ammonia 0.28 mg/L, Nitrite 0.38 mg/L, Nitrate 22.0 mg/L, Alkalinity 108 mg/L).',
    },
    {
      id: 'LOG-1001',
      timestamp: new Date(now - 48 * 3600000).toISOString(),
      date: formatAlertDate(now - 48 * 3600000),
      time: formatAlertTime(now - 48 * 3600000),
      pondId: 'POND-003',
      pondName: 'Pond C3 — South Basin',
      category: 'Sensor Node',
      summary: 'Sensor node AQX-NODE-P03 verified online and streaming 5 water quality probes.',
    },
  ];

  return {
    ponds,
    contacts,
    alertHistory,
    activityLogs,
    settings,
  };
}
