import machineData from "./machines.json";
import type { Machine } from "./types";

/** Yesterday's readings and the 14-day history for each machine. */
export const baselineMachines = machineData as Machine[];

export const baselineFor = (machineId: string) =>
  baselineMachines.find((machine) => machine.machineId === machineId.toUpperCase());
