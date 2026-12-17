import { PARAMETER_METADATA, PARAMETER_ORDER } from '../data/aquacultureConfig';
import type {
  ManualParameterKey,
  ParameterKey,
  ParameterPrediction,
  Pond,
  PredictionHorizonPoint,
  SensorParameterKey,
} from '../types/aquaguard';
import { evaluateParameterValue, getLatestManualTest, getRecommendedAction } from './pondHealthEngine';

/**
 * Replaceable ML Forecasting Interface.
 * Future external Python/TF/PyTorch forecasting APIs can implement this interface
 * without changing UI components.
 */
export interface ForecastingModel {
  readonly modelName: string;
  readonly modelDescription: string;
  predictAllParameters(pond: Pond): ParameterPrediction[];
}

const HORIZONS: { label: PredictionHorizonPoint['horizonLabel']; hours: number }[] = [
  { label: '1h', hours: 1 },
  { label: '3h', hours: 3 },
  { label: '6h', hours: 6 },
  { label: '12h', hours: 12 },
  { label: '24h', hours: 24 },
];

function computeLinearSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return 0;
  return (n * sumXY - sumX * sumX ? (n * sumXY - sumX * sumY) / denom : 0);
}

class LinearDiurnalBaselineModel implements ForecastingModel {
  readonly modelName = 'Trend & Diurnal Baseline Forecaster';
  readonly modelDescription =
    'Estimates short-term trajectory from recent historical pond readings and daily temperature/DO cycles. Designed as a replaceable module for future trained aquaculture ML models.';

  predictAllParameters(pond: Pond): ParameterPrediction[] {
    const latestManual = getLatestManualTest(pond);
    const nowMs = Date.now();
    const recentSensors = pond.sensorHistory.slice(-12);

    return PARAMETER_ORDER.map((key: ParameterKey) => {
      const meta = PARAMETER_METADATA[key];
      const range = pond.ranges[key];

      if (meta.source === 'Sensor') {
        const sKey = key as SensorParameterKey;
        const current = pond.currentSensor[sKey];
        const series = recentSensors.map((s) => s[sKey]);
        const slopePerStep = computeLinearSlope(series);
        // Dampen slope over 24h so projections remain physically realistic
        const hourlyDrift = Math.max(-0.08, Math.min(0.08, slopePerStep * 0.35));

        const horizons: PredictionHorizonPoint[] = [
          {
            horizonLabel: 'Now',
            hoursAhead: 0,
            predictedValue: Number(current.toFixed(meta.decimals)),
            timestamp: new Date(nowMs).toISOString(),
          },
          ...HORIZONS.map((h) => {
            const targetDate = new Date(nowMs + h.hours * 3600000);
            const targetHour = targetDate.getHours();
            const currentHour = new Date(nowMs).getHours();

            // Natural diurnal curve for DO, Temperature, pH
            let diurnalDelta = 0;
            if (sKey === 'do') {
              diurnalDelta =
                (Math.sin(((targetHour - 6) / 24) * Math.PI * 2) -
                  Math.sin(((currentHour - 6) / 24) * Math.PI * 2)) *
                0.38;
            } else if (sKey === 'temperature') {
              diurnalDelta =
                (Math.sin(((targetHour - 7) / 24) * Math.PI * 2) -
                  Math.sin(((currentHour - 7) / 24) * Math.PI * 2)) *
                0.85;
            } else if (sKey === 'ph') {
              diurnalDelta =
                (Math.sin(((targetHour - 6) / 24) * Math.PI * 2) -
                  Math.sin(((currentHour - 6) / 24) * Math.PI * 2)) *
                0.09;
            }

            const rawPred = current + hourlyDrift * h.hours * 0.45 + diurnalDelta;
            const bounded = Math.max(meta.scaleMin, Math.min(meta.scaleMax, rawPred));
            return {
              horizonLabel: h.label,
              hoursAhead: h.hours,
              predictedValue: Number(bounded.toFixed(meta.decimals)),
              timestamp: targetDate.toISOString(),
            };
          }),
        ];

        const pred24 = horizons[horizons.length - 1].predictedValue;
        const delta = pred24 - current;
        const threshold = meta.decimals >= 2 ? 0.05 : 0.25;
        const trend: ParameterPrediction['trend'] =
          delta > threshold ? 'Rising' : delta < -threshold ? 'Falling' : 'Stable';

        // Check worst risk across upcoming 24h
        let risk: ParameterPrediction['risk'] = 'Low';
        let firstRiskHorizon = 'No threshold breach projected in 24h';
        for (const pt of horizons.slice(1)) {
          const st = evaluateParameterValue(key, pt.predictedValue, range);
          if (st === 'Critical') {
            risk = 'High';
            firstRiskHorizon = `Next ${pt.horizonLabel}`;
            break;
          }
          if (st === 'Warning' && risk === 'Low') {
            risk = 'Moderate';
            firstRiskHorizon = `Next ${pt.horizonLabel}`;
          }
        }

        const worstPoint =
          risk === 'High'
            ? horizons.find((pt) => evaluateParameterValue(key, pt.predictedValue, range) === 'Critical')
            : risk === 'Moderate'
              ? horizons.find((pt) => evaluateParameterValue(key, pt.predictedValue, range) === 'Warning')
              : horizons[horizons.length - 1];

        const preventiveAction =
          risk === 'Low'
            ? 'Continue regular sensor monitoring and routine feeding.'
            : getRecommendedAction(
                key,
                worstPoint ? worstPoint.predictedValue : pred24,
                range,
                risk === 'High' ? 'Critical' : 'Warning'
              );

        return {
          parameter: key,
          label: meta.label,
          unit: range.unit,
          currentValue: current,
          predictedValue24h: pred24,
          horizons,
          trend,
          risk,
          expectedTimeWindow: firstRiskHorizon,
          preventiveAction,
        };
      }

      // Manual parameter projection from submitted manual test history
      const mKey = key as ManualParameterKey;
      if (!latestManual) {
        return {
          parameter: key,
          label: meta.label,
          unit: range.unit,
          currentValue: null,
          predictedValue24h: null,
          horizons: [],
          trend: 'Insufficient Data',
          risk: 'Unknown',
          expectedTimeWindow: 'Manual test required',
          preventiveAction: `Submit a manual ${meta.label} test to enable trend forecasting.`,
        };
      }

      const current = latestManual[mKey];
      const sortedManuals = [...pond.manualTests].sort(
        (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
      );
      let dailyChange = 0;
      if (sortedManuals.length >= 2) {
        const prev = sortedManuals[sortedManuals.length - 2];
        const curr = sortedManuals[sortedManuals.length - 1];
        const daysBetween = Math.max(
          1,
          (new Date(curr.submittedAt).getTime() - new Date(prev.submittedAt).getTime()) / 86400000
        );
        dailyChange = (curr[mKey] - prev[mKey]) / daysBetween;
      }

      const horizons: PredictionHorizonPoint[] = [
        {
          horizonLabel: 'Now',
          hoursAhead: 0,
          predictedValue: Number(current.toFixed(meta.decimals)),
          timestamp: new Date(nowMs).toISOString(),
        },
        ...HORIZONS.map((h) => {
          const val = Math.max(
            meta.scaleMin,
            Math.min(meta.scaleMax, current + (dailyChange * h.hours) / 24)
          );
          return {
            horizonLabel: h.label,
            hoursAhead: h.hours,
            predictedValue: Number(val.toFixed(meta.decimals)),
            timestamp: new Date(nowMs + h.hours * 3600000).toISOString(),
          };
        }),
      ];

      const pred24 = horizons[horizons.length - 1].predictedValue;
      const delta = pred24 - current;
      const trend: ParameterPrediction['trend'] =
        Math.abs(delta) < (meta.decimals >= 2 ? 0.02 : 0.5)
          ? 'Stable'
          : delta > 0
            ? 'Rising'
            : 'Falling';

      let risk: ParameterPrediction['risk'] = 'Low';
      let expectedWindow = 'Stable within next 24h';
      for (const pt of horizons) {
        const st = evaluateParameterValue(key, pt.predictedValue, range);
        if (st === 'Critical') {
          risk = 'High';
          expectedWindow = pt.hoursAhead === 0 ? 'Immediate (Current)' : `Next ${pt.horizonLabel}`;
          break;
        }
        if (st === 'Warning' && risk === 'Low') {
          risk = 'Moderate';
          expectedWindow = pt.hoursAhead === 0 ? 'Immediate (Current)' : `Next ${pt.horizonLabel}`;
        }
      }

      return {
        parameter: key,
        label: meta.label,
        unit: range.unit,
        currentValue: current,
        predictedValue24h: pred24,
        horizons,
        trend,
        risk,
        expectedTimeWindow: expectedWindow,
        preventiveAction:
          risk === 'Low'
            ? 'Maintain regular water testing schedule every 2–3 days.'
            : getRecommendedAction(key, pred24, range, risk === 'High' ? 'Critical' : 'Warning'),
      };
    });
  }
}

export const activeForecastingModel: ForecastingModel = new LinearDiurnalBaselineModel();
