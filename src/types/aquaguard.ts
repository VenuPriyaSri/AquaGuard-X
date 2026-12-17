export type ParameterKey =
  | 'do'
  | 'temperature'
  | 'ph'
  | 'salinity'
  | 'turbidity'
  | 'ammonia'
  | 'nitrite'
  | 'nitrate'
  | 'alkalinity';

export type SensorParameterKey = 'do' | 'temperature' | 'ph' | 'salinity' | 'turbidity';
export type ManualParameterKey = 'ammonia' | 'nitrite' | 'nitrate' | 'alkalinity';

export type ParameterStatus = 'Normal' | 'Warning' | 'Critical' | 'Testing Required';
export type PondHealthStatus = 'Healthy' | 'Warning' | 'Critical';
export type AlertSeverity = 'Warning' | 'Critical';
export type CallStatus = 'Answered' | 'Missed' | 'Unreachable' | 'SMS Delivered' | 'Pending' | 'Waiting';
export type AlertLanguage = 'English' | 'Telugu' | 'Hindi';

export type PageRoute =
  | 'home'
  | 'sensor-monitoring'
  | 'manual-testing'
  | 'pond-health'
  | 'alert-calls'
  | 'alert-history'
  | 'pond-management'
  | 'ml-predictions'
  | 'settings'
  | 'range-configuration';

export interface ParameterMetadata {
  key: ParameterKey;
  label: string;
  shortLabel: string;
  unit: string;
  source: 'Sensor' | 'Manual';
  sensorName?: string;
  decimals: number;
  step: number;
  chartColor: string;
  scaleMin: number;
  scaleMax: number;
}

export interface ParameterRange {
  min: number;
  max: number;
  warningLow: number;
  warningHigh: number;
  criticalLow: number;
  criticalHigh: number;
  unit: string;
}

export type PondRanges = Record<ParameterKey, ParameterRange>;

export interface SensorReadingSnapshot {
  timestamp: string;
  do: number;
  temperature: number;
  ph: number;
  salinity: number;
  turbidity: number;
}

export interface ManualTestRecord {
  id: string;
  pondId: string;
  testDate: string;
  submittedAt: string;
  ammonia: number;
  nitrite: number;
  nitrate: number;
  alkalinity: number;
}

export interface Pond {
  id: string;
  name: string;
  areaAcres: number;
  shrimpSeedCount: number;
  stockingDate: string;
  sensorNodeId: string;
  sensorConnected: boolean;
  lastCommunication: string;
  currentSensor: SensorReadingSnapshot;
  sensorHistory: SensorReadingSnapshot[];
  manualTests: ManualTestRecord[];
  ranges: PondRanges;
}

export interface WorkerContact {
  id: string;
  name: string;
  mobile: string;
  assignedPondIds: string[];
  role?: string;
}

export interface AlertLogEntry {
  id: string;
  pondId: string;
  pondName: string;
  alertType: 'SMS' | 'Voice Call' | 'System Alert';
  parameter: ParameterKey;
  parameterLabel: string;
  value: number;
  unit: string;
  severity: AlertSeverity;
  timestamp: string;
  date: string;
  time: string;
  contactName: string;
  mobile: string;
  callStatus: CallStatus;
  language: AlertLanguage;
  simulated: boolean;
  messagePreview?: string;
}

export interface FarmSettings {
  language: AlertLanguage;
  farmerName?: string;
  companyName: string;
  farmName: string;
  farmLocation: string;
  waterSource: string;
  registeredMobile: string;
  smsEnabled: boolean;
  voiceCallEnabled: boolean;
  escalationWaitSeconds: number;
  consecutiveReadingsRequired: number;
  alertCooldownMinutes: number;
  defaultPondId: string;
}

export interface ActiveEscalation {
  id: string;
  pondId: string;
  pondName: string;
  parameter: ParameterKey;
  parameterLabel: string;
  currentValue: number;
  unit: string;
  safeRangeText: string;
  recommendedAction: string;
  language: AlertLanguage;
  startedAt: string;
  step: 'sms_sent' | 'waiting_confirmation' | 'voice_calling' | 'completed';
  remainingWaitSeconds: number;
  voiceScript: string;
  workerStatuses: {
    contactId: string;
    contactName: string;
    mobile: string;
    smsStatus: 'SMS Delivered' | 'Pending';
    callStatus: CallStatus;
  }[];
  simulated: boolean;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  date: string;
  time: string;
  pondId: string;
  pondName: string;
  category: 'Manual Test' | 'Sensor Node' | 'Range Config' | 'Pond Management' | 'Alert Dispatch' | 'Settings';
  summary: string;
}

export interface AppStatePayload {
  ponds: Pond[];
  contacts: WorkerContact[];
  alertHistory: AlertLogEntry[];
  activityLogs?: ActivityLogEntry[];
  settings: FarmSettings;
}

export interface PredictionHorizonPoint {
  horizonLabel: 'Now' | '1h' | '3h' | '6h' | '12h' | '24h';
  hoursAhead: number;
  predictedValue: number;
  timestamp: string;
}

export interface ParameterPrediction {
  parameter: ParameterKey;
  label: string;
  unit: string;
  currentValue: number | null;
  predictedValue24h: number | null;
  horizons: PredictionHorizonPoint[];
  trend: 'Rising' | 'Falling' | 'Stable' | 'Insufficient Data';
  risk: 'Low' | 'Moderate' | 'High' | 'Unknown';
  expectedTimeWindow: string;
  preventiveAction: string;
}
