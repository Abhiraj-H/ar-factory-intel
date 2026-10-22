import type { MachineStatus } from "./types";

// Readings at or above these limits are flagged as outside the safe operating range.
export const TEMPERATURE_LIMIT = 82;
export const VIBRATION_LIMIT = 4;

export const CRITICAL_RISK = 0.58;
export const ATTENTION_RISK = 0.35;

export const statusAccent: Record<MachineStatus, string> = {
  healthy: "#38e7c2",
  attention: "#f5aa41",
  critical: "#ff5d4d",
};

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export function calculateFailureProbability(
  temperature: number,
  vibration: number,
  oee: number,
) {
  const normalizedTemp = clamp((temperature - 45) / 50);
  const normalizedVibration = clamp((vibration - 0.5) / 5.5);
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
