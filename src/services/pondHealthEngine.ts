import { MANUAL_PARAMETER_KEYS, PARAMETER_METADATA, PARAMETER_ORDER, SENSOR_PARAMETER_KEYS } from '../data/aquacultureConfig';
import type {
  AlertLanguage,
  ManualTestRecord,
  ParameterKey,
  ParameterRange,
  ParameterStatus,
  Pond,
  PondHealthStatus,
} from '../types/aquaguard';

export interface EvaluatedParameter {
  key: ParameterKey;
  label: string;
  source: 'Sensor' | 'Manual';
  value: number | null;
  unit: string;
  status: ParameterStatus;
  safeRangeText: string;
  isOutdated: boolean;
  lastUpdatedText: string;
  recommendedAction: string;
}

export interface PondHealthEvaluation {
  score: number;
  status: PondHealthStatus;
  hasMissingData: boolean;
  hasOutdatedData: boolean;
  missingParameters: string[];
  outdatedParameters: string[];
  explanation: string;
  actionSummary: string;
  parameters: EvaluatedParameter[];
}

const MANUAL_STALE_DAYS = 7;

export function getLatestManualTest(pond: Pond): ManualTestRecord | null {
  if (!pond.manualTests || pond.manualTests.length === 0) {
    return null;
  }
  return [...pond.manualTests].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  )[0];
}

export function evaluateParameterValue(
  key: ParameterKey,
  value: number | null,
  range: ParameterRange
): ParameterStatus {
  if (value === null || Number.isNaN(value)) {
    return 'Testing Required';
  }

  // Lower bound critical / warning checks (for parameters where low values matter)
  const hasLowerThreshold = !['ammonia', 'nitrite', 'nitrate'].includes(key);

  if (hasLowerThreshold && value <= range.criticalLow) {
    return 'Critical';
  }
  if (value >= range.criticalHigh) {
    return 'Critical';
  }

  if (hasLowerThreshold && value < range.min) {
    return value <= range.warningLow ? 'Warning' : 'Warning';
  }
  if (value > range.max) {
    return 'Warning';
  }

  return 'Normal';
}

export function formatSafeRange(key: ParameterKey, range: ParameterRange): string {
  if (['ammonia', 'nitrite', 'nitrate'].includes(key)) {
    return `0 – ${range.max} ${range.unit}`;
  }
  return `${range.min} – ${range.max} ${range.unit}`;
}

export function getRecommendedAction(
  key: ParameterKey,
  value: number | null,
  range: ParameterRange,
  status: ParameterStatus
): string {
  if (status === 'Testing Required' || value === null) {
    return `Collect water sample and submit manual ${PARAMETER_METADATA[key].label} test.`;
  }
  if (status === 'Normal') {
    return 'Maintain routine aeration and feeding schedule.';
  }

  const isLow = value < range.min;

  switch (key) {
    case 'do':
      return isLow
        ? 'Turn on all paddlewheel aerators immediately and reduce or pause feeding.'
        : 'Check DO probe calibration and reduce excess aeration if supersaturated.';
    case 'temperature':
      return isLow
        ? 'Reduce water exchange during cold hours and monitor shrimp feeding activity.'
        : 'Increase pond water depth, run aerators for mixing, and avoid midday feeding.';
    case 'ph':
      return isLow
        ? 'Apply agricultural lime / dolomite gradually and verify pond alkalinity.'
        : 'Flush partial surface water and check for dense algae bloom.';
    case 'salinity':
      return isLow
        ? 'Limit freshwater inflow and monitor osmoregulation stress in shrimp.'
        : 'Add fresh reservoir water gradually to lower salinity.';
    case 'turbidity':
      return isLow
        ? 'Fertilize carefully to encourage balanced phytoplankton bloom.'
        : 'Exchange 15–20% water with settled reservoir water and check suspended solids.';
    case 'ammonia':
      return 'Pause feeding, run continuous aeration, apply probiotic/zeolite, and perform partial water exchange.';
    case 'nitrite':
      return 'Increase aeration, apply pond salt/calcium if appropriate, and reduce feed load.';
    case 'nitrate':
      return 'Schedule partial water exchange with clean reservoir water and check bio-load.';
    case 'alkalinity':
      return isLow
        ? 'Apply sodium bicarbonate or agricultural lime to buffer pH stability.'
        : 'Perform partial water exchange and stop lime applications.';
  }
}

export function evaluatePondHealth(pond: Pond): PondHealthEvaluation {
  const latestManual = getLatestManualTest(pond);
  const nowMs = Date.now();
  const manualAgeDays = latestManual
    ? (nowMs - new Date(latestManual.submittedAt).getTime()) / 86400000
    : Infinity;
  const isManualOutdated = latestManual !== null && manualAgeDays > MANUAL_STALE_DAYS;
  const sensorAgeMinutes = (nowMs - new Date(pond.lastCommunication).getTime()) / 60000;
  const isSensorOutdated = !pond.sensorConnected || sensorAgeMinutes > 30;

  let score = 100;
  const missingParameters: string[] = [];
  const outdatedParameters: string[] = [];
  const criticalParams: EvaluatedParameter[] = [];
  const warningParams: EvaluatedParameter[] = [];

  const evaluated: EvaluatedParameter[] = PARAMETER_ORDER.map((key) => {
    const meta = PARAMETER_METADATA[key];
    const range = pond.ranges[key];
    let value: number | null = null;
    let isOutdated = false;
    let lastUpdatedText = '';

    if (meta.source === 'Sensor') {
      const sKey = key as (typeof SENSOR_PARAMETER_KEYS)[number];
      value = pond.currentSensor[sKey];
      isOutdated = isSensorOutdated;
      lastUpdatedText = pond.sensorConnected
        ? new Date(pond.currentSensor.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        : 'Sensor Disconnected';
      if (isOutdated) {
        outdatedParameters.push(meta.label);
        score -= 4;
      }
    } else {
      const mKey = key as (typeof MANUAL_PARAMETER_KEYS)[number];
      value = latestManual ? latestManual[mKey] : null;
      isOutdated = isManualOutdated;
      lastUpdatedText = latestManual ? latestManual.testDate : 'Not tested';
      if (value === null) {
        missingParameters.push(meta.label);
        score -= 6;
      } else if (isOutdated) {
        outdatedParameters.push(meta.label);
        score -= 3;
      }
    }

    const status = evaluateParameterValue(key, value, range);
    if (status === 'Critical') {
      score -= meta.key === 'do' || meta.key === 'ammonia' ? 25 : 18;
    } else if (status === 'Warning') {
      score -= 10;
    }

    const item: EvaluatedParameter = {
      key,
      label: meta.label,
      source: meta.source,
      value,
      unit: range.unit,
      status,
      safeRangeText: formatSafeRange(key, range),
      isOutdated,
      lastUpdatedText,
      recommendedAction: getRecommendedAction(key, value, range, status),
    };

    if (status === 'Critical') criticalParams.push(item);
    if (status === 'Warning') warningParams.push(item);
    return item;
  });

  score = Math.max(0, Math.min(100, Math.round(score)));

  let status: PondHealthStatus = 'Healthy';
  if (criticalParams.length > 0 || score < 60) {
    status = 'Critical';
  } else if (warningParams.length > 0 || missingParameters.length > 0 || isSensorOutdated || score < 85) {
    status = 'Warning';
  }

  const reasons: string[] = [];
  if (criticalParams.length > 0) {
    reasons.push(
      `Critical levels detected in ${criticalParams.map((p) => `${p.label} (${p.value} ${p.unit})`).join(', ')}.`
    );
  }
  if (warningParams.length > 0) {
    reasons.push(
      `Warning thresholds reached for ${warningParams.map((p) => `${p.label} (${p.value} ${p.unit})`).join(', ')}.`
    );
  }
  if (missingParameters.length > 0) {
    reasons.push(
      `Manual water test results are required for ${missingParameters.join(', ')}. Score includes a missing-data penalty until tested.`
    );
  }
  if (outdatedParameters.length > 0) {
    reasons.push(
      `Data may be outdated for ${outdatedParameters.join(', ')}.`
    );
  }
  if (reasons.length === 0) {
    reasons.push('All 9 sensor and manual water quality parameters are within configured safe ranges.');
  }

  const primaryAction =
    criticalParams[0]?.recommendedAction ||
    warningParams[0]?.recommendedAction ||
    (missingParameters.length > 0
      ? 'Submit manual water test results on the Manual Water Testing page for complete analysis.'
      : 'Continue routine pond observation and regular sensor checks.');

  return {
    score,
    status,
    hasMissingData: missingParameters.length > 0,
    hasOutdatedData: outdatedParameters.length > 0,
    missingParameters,
    outdatedParameters,
    explanation: reasons.join(' '),
    actionSummary: primaryAction,
    parameters: evaluated,
  };
}

export function buildLocalizedVoiceMessage(params: {
  language: AlertLanguage;
  pondName: string;
  parameterLabel: string;
  currentValue: number;
  unit: string;
  safeRangeText: string;
  recommendedAction: string;
}): string {
  const { language, pondName, parameterLabel, currentValue, unit, safeRangeText, recommendedAction } = params;

  if (language === 'Telugu') {
    return `అత్యవసర AQUAGUARD X హెచ్చరిక. ${pondName} చెరువులో ${parameterLabel} ప్రమాదకర స్థాయిలో ఉంది. ప్రస్తుత విలువ ${currentValue} ${unit}. సురక్షిత పరిధి ${safeRangeText}. దయచేసి వెంటనే చెరువును తనిఖీ చేసి తగిన చర్య తీసుకోండి: ${recommendedAction}`;
  }

  if (language === 'Hindi') {
    return `आपातकालीन AQUAGUARD X चेतावनी। ${pondName} तालाब में ${parameterLabel} खतरनाक स्तर पर है। वर्तमान मान ${currentValue} ${unit} है। सुरक्षित सीमा ${safeRangeText} है। कृपया तुरंत जांच करें और कार्रवाई करें: ${recommendedAction}`;
  }

  return `Emergency AQUAGUARD X alert. In ${pondName}, ${parameterLabel} is at a critical level of ${currentValue} ${unit}, outside the configured safe range of ${safeRangeText}. Immediate action required: ${recommendedAction}`;
}
