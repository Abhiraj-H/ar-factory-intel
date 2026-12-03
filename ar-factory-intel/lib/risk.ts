import type { MachineStatus } from "./types";

// Readings at or above these limits are flagged as outside the safe operating range, and at the
// trip levels the simulated machines stop. Vibration follows the zone boundaries of ISO 10816-3
// for group 2 machines (15-300 kW) on flexible supports: B/C 4.5 mm/s (alarm), C/D 7.1 mm/s (trip).
// The temperature limits are the plant's own settings for the simulated machines; the recorded
// machines carry limits derived from their datasets (lib/recordings.ts).
export const TEMPERATURE_LIMIT = 82;
export const TRIP_TEMPERATURE = 96;
export const VIBRATION_LIMIT = 4.5;
export const TRIP_VIBRATION = 7.1;

export const CRITICAL_RISK = 0.58;
export const ATTENTION_RISK = 0.35;

export const statusAccent: Record<MachineStatus, string> = {
  healthy: "#38e7c2",
  attention: "#f5aa41",
  critical: "#ff5d4d",
};

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

/** Healthy (low) and failing (high) reference points that each reading is normalised between. */
export type RiskScale = { temperature: { low: number; high: number }; vibration: { low: number; high: number } };

export const defaultRiskScale: RiskScale = { temperature: { low: 45, high: 95 }, vibration: { low: 0.5, high: 6 } };

export function calculateFailureProbability(
  temperature: number,
  vibration: number,
  oee: number,
  scale: RiskScale = defaultRiskScale,
) {
  const normalizedTemp = clamp((temperature - scale.temperature.low) / (scale.temperature.high - scale.temperature.low));
  const normalizedVibration = clamp((vibration - scale.vibration.low) / (scale.vibration.high - scale.vibration.low));
  return Number(
    clamp(
      0.4 * normalizedTemp +
        0.3 * normalizedVibration +
        0.3 * (1 - oee),
    ).toFixed(2),
  );
}

export function statusFromProbability(probability: number): MachineStatus {
  if (probability >= CRITICAL_RISK) return "critical";
  if (probability >= ATTENTION_RISK) return "attention";
  return "healthy";
}

// Human-readable list of the readings that are currently out of range.
export function abnormalReadings(temperature: number, vibration: number) {
  const readings: string[] = [];
  if (temperature >= TEMPERATURE_LIMIT) readings.push("Temperature");
  if (vibration >= VIBRATION_LIMIT) readings.push("Vibration");
  return readings;
}
