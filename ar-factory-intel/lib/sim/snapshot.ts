import { SHIFT_SECONDS, oeeOf, shiftAt } from "./engine.ts";
import type { Condition, FaultKind, MachineState, PlantEvent, PlantState } from "./engine.ts";
import { lineFlow, lineIds, lineNames } from "../plant.ts";
import type { LineId, MachineKind } from "../plant.ts";
import type { MachineStatus } from "../types";

export type MachineSnapshot = {
  machineId: string;
  name: string;
  line: LineId | null;
  kind: MachineKind;
  /** True when the readings are replayed from a real recording rather than simulated. */
  recorded: boolean;
  model: string;
  serial: string;
  year: number;
  ratedPower: string;
  state: MachineState;
  fault: FaultKind | null;
  condition: Condition | null;
  status: MachineStatus;
  risk: number;
  temperature: number;
  vibration: number;
  speed: number;
  wear: number;
  good: number;
  scrap: number;
  /** Good parts the machine should have made by now at its rated pace. */
  targetToDate: number;
  oee: number;
  availability: number;
  performance: number;
  quality: number;
  downtimeMinutes: number;
  serviceSecondsLeft: number | null;
  faultSeconds: number | null;
};

export type LineSnapshot = {
  id: LineId;
  name: string;
  flow: string[];
  buffers: number[];
  shipped: number;
};

export type PlantSnapshot = {
  t: number;
  shiftName: string;
  shiftStart: number;
  shiftProgress: number;
  machines: MachineSnapshot[];
  lines: LineSnapshot[];
  events: PlantEvent[];
  totals: { oee: number; good: number; targetToDate: number; alarms: number; stopped: number };
};

// Rated pace assumes the plant's usual 85% of ideal throughput.
const TARGET_EFFICIENCY = 0.85;

export function snapshotOf(plant: PlantState): PlantSnapshot {
  const machines = plant.machines.map((machine): MachineSnapshot => {
    const { spec } = machine;
    const oee = oeeOf(plant, machine);
    return {
      machineId: spec.machineId,
      name: spec.name,
      line: spec.line,
      kind: spec.kind,
      recorded: spec.recording !== undefined,
      model: spec.model,
      serial: spec.serial,
      year: spec.year,
      ratedPower: spec.ratedPower,
      state: machine.state,
      fault: machine.fault,
      condition: machine.condition,
      status: machine.status,
      risk: machine.risk,
      temperature: machine.temperature,
      vibration: machine.vibration,
      speed: machine.speed,
      wear: machine.wear,
      good: machine.good,
      scrap: machine.scrap,
      targetToDate: spec.line === null ? 0 : Math.round((plant.t / spec.cycleTime) * TARGET_EFFICIENCY),
      ...oee,
      downtimeMinutes: Math.round(machine.downSeconds / 60),
      serviceSecondsLeft: machine.serviceUntil === null ? null : Math.max(0, machine.serviceUntil - plant.t),
      faultSeconds: machine.faultAt === null || machine.state !== "fault" ? null : plant.t - machine.faultAt,
    };
  });

  const lines = lineIds.map((id) => ({
    id,
    name: lineNames[id],
    flow: lineFlow[id],
    buffers: [...plant.buffers[id]],
    shipped: plant.shipped[id],
  }));

  // Plant OEE and output count the production machines; utilities make no parts.
  const production = machines.filter((machine) => machine.line !== null);
  return {
    t: plant.t,
    shiftName: shiftAt(plant.shiftStart).name,
    shiftStart: plant.shiftStart,
    shiftProgress: plant.t / SHIFT_SECONDS,
    machines,
    lines,
    events: plant.events.map((event) => ({ ...event })),
    totals: {
      oee: production.reduce((total, machine) => total + machine.oee, 0) / production.length,
      good: production.reduce((total, machine) => total + machine.good, 0),
      targetToDate: production.reduce((total, machine) => total + machine.targetToDate, 0),
      alarms: machines.filter((machine) => machine.status !== "healthy").length,
      stopped: machines.filter((machine) => machine.state === "fault" || machine.state === "maintenance").length,
    },
  };
}
