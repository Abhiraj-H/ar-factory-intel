import type { HistoryPoint, Machine, MachineStatus } from "./types";

const machineTypes = [
  "CNC Mill",
  "Hydraulic Press",
  "Laser Cutter",
  "Assembly Robot",
  "Packaging Cell",
  "Injection Molder",
  "Lathe Station",
  "Welding Robot",
];

const clamp = (value: number, min = 0, max = 1) =>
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
  if (probability >= 0.58) return "critical";
  if (probability >= 0.35) return "attention";
  return "healthy";
}

// Deterministic generator so demos remain stable across refreshes.
export function generateMachines(count = 8): Machine[] {
  return Array.from({ length: count }, (_, index) => {
    const riskBias = index === 2 ? 20 : index === 5 ? 13 : 0;
    const temperature = 58 + ((index * 7) % 18) + riskBias;
    const vibration = Number((1.2 + ((index * 0.47) % 2.4) + riskBias / 18).toFixed(1));
    const oee = Number((0.9 - ((index * 0.035) % 0.2) - riskBias / 450).toFixed(2));
    const failureProbability = calculateFailureProbability(
      temperature,
      vibration,
      oee,
    );
    const history: HistoryPoint[] = Array.from({ length: 14 }, (_, day) => ({
      date: new Date(Date.UTC(2026, 8, 2 + day)).toISOString().slice(0, 10),
      temperature: Number(
        (temperature - 5 + Math.sin((day + index) / 2) * 4 + day * 0.25).toFixed(1),
      ),
      vibration: Number(
        Math.max(0.4, vibration - 0.5 + Math.cos((day + index) / 2.4) * 0.35 + day * 0.025).toFixed(1),
      ),
      oee: Number(clamp(oee + Math.sin(day / 2) * 0.035, 0.55, 0.96).toFixed(2)),
      production: Math.round(1010 + index * 43 + day * 12 + Math.sin(day) * 38),
    }));

    return {
      machineId: `MACHINE-${String(index + 1).padStart(2, "0")}`,
      name: machineTypes[index] ?? `Machine ${index + 1}`,
      line: `LINE ${String.fromCharCode(65 + Math.floor(index / 3))}`,
      production: 1080 + index * 46,
      target: 1400,
      efficiency: Number((oee + 0.04).toFixed(2)),
      oee,
      downtimeMinutes: 8 + index * 5 + (riskBias ? 17 : 0),
      defectRate: Number((0.012 + index * 0.003 + riskBias / 1200).toFixed(3)),
      temperature,
      vibration,
      failureProbability,
      status: statusFromProbability(failureProbability),
      lastMaintenance: `2026-0${index < 4 ? 8 : 7}-${String(2 + index * 2).padStart(2, "0")}`,
      history,
    };
  });
}
