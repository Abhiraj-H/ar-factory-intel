// Deterministic plant simulation. One step is one second of plant time. Every device that
// replays the same shift from its start reaches the same state, so the phone, the laptop and the
// API all agree without a backend. Interventions (faults, repairs, speed) apply to the local copy.

import {
  ATTENTION_RISK,
  CRITICAL_RISK,
  TEMPERATURE_LIMIT,
  VIBRATION_LIMIT,
  calculateFailureProbability,
  clamp,
} from "../risk.ts";
import { lineFlow, lineIds, machineSpecs } from "../plant.ts";
import type { LineId, MachineSpec } from "../plant.ts";
import type { MachineStatus } from "../types";

export const SHIFT_SECONDS = 8 * 60 * 60;
const SHIFT_MS = SHIFT_SECONDS * 1000;
// Shifts start at 06:00, 14:00 and 22:00 IST, which is 00:30, 08:30 and 16:30 UTC.
const SHIFT_OFFSET_MS = 30 * 60 * 1000;
const SHIFT_NAMES = ["Shift 1", "Shift 2", "Shift 3"];

export const BUFFER_CAPACITY = 8;
export const MIN_SPEED = 0.6;
export const MAX_SPEED = 1.25;
const AMBIENT_TEMPERATURE = 31;
const TRIP_TEMPERATURE = 96;
const TRIP_VIBRATION = 6.2;
const TECHNICIAN_DISPATCH_SECONDS = 240;
const TECHNICIAN_SERVICE_SECONDS = 150;
const PLANNED_SERVICE_SECONDS = 180;
const GUIDED_REPAIR_SERVICE_SECONDS = 12;
const MAX_EVENTS = 60;
/** The demo machine loses coolant on a fixed schedule, so every screen shows the same red plate. */
export const DEMO_INCIDENT = { machineId: "MACHINE-03", every: 12 * 60, at: 90 };

export type MachineState = "running" | "starved" | "blocked" | "fault" | "maintenance";
export type FaultKind = "overheat" | "bearing" | "jam";
/** A developing problem that has not tripped the machine yet. */
export type Condition = "coolant" | "bearing";
export type EventSeverity = "critical" | "warning" | "info";

export type PlantEvent = {
  id: number;
  t: number;
  machineId: string | null;
  severity: EventSeverity;
  message: string;
};

export type MachineRuntime = {
  spec: MachineSpec;
  state: MachineState;
  holding: boolean;
  progress: number;
  wear: number;
  temperature: number;
  vibration: number;
  speed: number;
  good: number;
  scrap: number;
  downSeconds: number;
  condition: Condition | null;
  fault: FaultKind | null;
  faultAt: number | null;
  serviceUntil: number | null;
  status: MachineStatus;
  risk: number;
  completedCycles: number;
  temperatureAlarm: boolean;
  vibrationAlarm: boolean;
};

export type PlantState = {
  shiftIndex: number;
  shiftStart: number;
  t: number;
  machines: MachineRuntime[];
  buffers: Record<LineId, number[]>;
  shipped: Record<LineId, number>;
  events: PlantEvent[];
  nextEventId: number;
  rng: number;
};

export function shiftAt(now: number) {
  const index = Math.floor((now - SHIFT_OFFSET_MS) / SHIFT_MS);
  const start = index * SHIFT_MS + SHIFT_OFFSET_MS;
  return { index, start, end: start + SHIFT_MS, name: SHIFT_NAMES[((index % 3) + 3) % 3] };
}

// mulberry32: small, fast, and identical in every JavaScript engine.
function random(plant: PlantState) {
  plant.rng = (plant.rng + 0x6d2b79f5) | 0;
  let value = plant.rng;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

const noise = (plant: PlantState, amplitude: number) => (random(plant) - 0.5) * 2 * amplitude;

function heatFromWear(spec: MachineSpec, wear: number, speed: number) {
  return spec.nominalTemperature + 18 * wear + 14 * (speed - 1);
}

function vibrationFromWear(spec: MachineSpec, wear: number, speed: number) {
  return spec.nominalVibration + 2.2 * wear * wear + 1.2 * (speed - 1);
}

export function createPlant(shiftIndex: number): PlantState {
  const plant: PlantState = {
    shiftIndex,
    shiftStart: shiftIndex * SHIFT_MS + SHIFT_OFFSET_MS,
    t: 0,
    machines: [],
    buffers: { A: [], B: [], C: [] },
    shipped: { A: 0, B: 0, C: 0 },
    events: [],
    nextEventId: 1,
    rng: (shiftIndex * 2654435761) | 0,
  };

  plant.machines = machineSpecs.map((spec) => {
    const wear = clamp(spec.initialWear + noise(plant, 0.08), 0.02, 0.85);
    return {
      spec,
      state: "running",
      holding: false,
      progress: 0,
      wear,
      temperature: heatFromWear(spec, wear, 1),
      vibration: vibrationFromWear(spec, wear, 1),
      speed: 1,
      good: 0,
      scrap: 0,
      downSeconds: 0,
      condition: null,
      fault: null,
      faultAt: null,
      serviceUntil: null,
      status: "healthy",
      risk: 0,
      completedCycles: 0,
      temperatureAlarm: false,
      vibrationAlarm: false,
    };
  });

  for (const line of lineIds) {
    plant.buffers[line] = lineFlow[line].slice(1).map(() => BUFFER_CAPACITY / 2);
  }
  plant.machines.forEach((machine) => updateHealth(plant, machine));
  return plant;
}

export const machineById = (plant: PlantState, machineId: string) =>
  plant.machines.find((machine) => machine.spec.machineId === machineId.toUpperCase());

function log(plant: PlantState, machineId: string | null, severity: EventSeverity, message: string) {
  plant.events.unshift({ id: plant.nextEventId++, t: plant.t, machineId, severity, message });
  if (plant.events.length > MAX_EVENTS) plant.events.length = MAX_EVENTS;
}

export function oeeOf(plant: PlantState, machine: MachineRuntime) {
  const elapsed = Math.max(1, plant.t);
  const operating = Math.max(1, elapsed - machine.downSeconds);
  const count = machine.good + machine.scrap;
  const availability = operating / elapsed;
  const performance = clamp((count * (machine.spec.cycleTime / MAX_SPEED)) / operating);
  const quality = count ? machine.good / count : 1;
  return { availability, performance, quality, oee: availability * performance * quality };
}

const level = { healthy: 0, attention: 1, critical: 2 } as const;

function updateHealth(plant: PlantState, machine: MachineRuntime) {
  machine.risk = calculateFailureProbability(machine.temperature, machine.vibration, oeeOf(plant, machine).oee);
  if (machine.state === "fault") {
    machine.status = "critical";
    return;
  }
  // Hysteresis keeps a machine hovering at a threshold from flapping between bands.
  const raised = machine.risk >= CRITICAL_RISK ? "critical" : machine.risk >= ATTENTION_RISK ? "attention" : "healthy";
  const lowered = machine.risk >= CRITICAL_RISK - 0.03 ? "critical" : machine.risk >= ATTENTION_RISK - 0.03 ? "attention" : "healthy";
  if (level[raised] > level[machine.status]) machine.status = raised;
  else if (level[lowered] < level[machine.status]) machine.status = lowered;
}

function trip(plant: PlantState, machine: MachineRuntime, fault: FaultKind) {
  machine.state = "fault";
  machine.fault = fault;
  machine.faultAt = plant.t;
  machine.condition = null;
  const reason = {
    overheat: `tripped on over-temperature at ${machine.temperature.toFixed(1)} °C`,
    bearing: `tripped on vibration at ${machine.vibration.toFixed(1)} mm/s`,
    jam: "stopped: part jammed in the work zone",
  }[fault];
  log(plant, machine.spec.machineId, "critical", `${machine.spec.name} ${reason}`);
}

function startService(plant: PlantState, machine: MachineRuntime, seconds: number, message: string) {
  machine.state = "maintenance";
  machine.serviceUntil = plant.t + seconds;
  machine.fault = null;
  machine.condition = null;
  log(plant, machine.spec.machineId, "info", message);
}

function stepMachine(plant: PlantState, machine: MachineRuntime, line: LineId, position: number) {
  const { spec } = machine;
  const flow = lineFlow[line];
  const buffers = plant.buffers[line];

  if (machine.state === "maintenance") {
    machine.downSeconds += 1;
    if (machine.serviceUntil !== null && plant.t >= machine.serviceUntil) {
      machine.state = "running";
      machine.serviceUntil = null;
      machine.wear = 0.04;
      log(plant, spec.machineId, "info", `${spec.name} back in production`);
    }
  } else if (machine.state === "fault") {
    machine.downSeconds += 1;
    if (machine.faultAt !== null && plant.t - machine.faultAt >= TECHNICIAN_DISPATCH_SECONDS) {
      startService(plant, machine, TECHNICIAN_SERVICE_SECONDS, `Technician servicing ${spec.name}`);
    }
  } else {
    if (!machine.holding && (position === 0 || buffers[position - 1] > 0)) {
      if (position > 0) buffers[position - 1] -= 1;
      machine.holding = true;
      machine.progress = 0;
    }
    if (!machine.holding) {
      machine.state = "starved";
    } else {
      if (machine.progress < 1) {
        machine.progress = Math.min(1, machine.progress + machine.speed / spec.cycleTime);
        machine.wear = Math.min(1, machine.wear + spec.wearRate * machine.speed * machine.speed);
        machine.state = "running";
      }
      if (machine.progress >= 1) {
        const last = position === flow.length - 1;
        if (last || buffers[position] < BUFFER_CAPACITY) {
          const scrapped = random(plant) < 0.004 + 0.05 * machine.wear * machine.wear;
          if (scrapped) machine.scrap += 1;
          else {
            machine.good += 1;
            if (last) plant.shipped[line] += 1;
            else buffers[position] += 1;
          }
          machine.holding = false;
          machine.completedCycles += 1;
        } else {
          machine.state = "blocked";
        }
      }
    }
  }

  // Thermal and mechanical response. Developing conditions push hard so a fault plays out in seconds.
  const running = machine.state === "running";
  const stopped = machine.state === "fault" || machine.state === "maintenance";
  let targetTemperature = heatFromWear(spec, machine.wear, machine.speed);
  if (stopped) targetTemperature = AMBIENT_TEMPERATURE + (targetTemperature - AMBIENT_TEMPERATURE) * 0.45;
  if (machine.condition === "coolant") targetTemperature += 38;
  if (machine.fault === "overheat") targetTemperature += 14;
  const thermalRate = machine.condition === "coolant" ? 0.07 : stopped ? 0.006 : 0.012;
  machine.temperature += (targetTemperature - machine.temperature) * thermalRate + noise(plant, 0.12);

  let targetVibration = running ? vibrationFromWear(spec, machine.wear, machine.speed) : stopped ? 0.2 : spec.nominalVibration * 0.6;
  if (machine.condition === "bearing" && running) targetVibration += 5.5;
  const vibrationRate = machine.condition === "bearing" ? 0.08 : 0.15;
  machine.vibration = Math.max(0.1, machine.vibration + (targetVibration - machine.vibration) * vibrationRate + noise(plant, 0.05));

  if (!stopped) {
    if (machine.temperature >= TRIP_TEMPERATURE) trip(plant, machine, "overheat");
    else if (machine.vibration >= TRIP_VIBRATION) trip(plant, machine, "bearing");
  }

  if (!machine.temperatureAlarm && machine.temperature >= TEMPERATURE_LIMIT) {
    machine.temperatureAlarm = true;
    log(plant, spec.machineId, "warning", `${spec.name} temperature high, ${machine.temperature.toFixed(1)} °C`);
  } else if (machine.temperatureAlarm && machine.temperature < TEMPERATURE_LIMIT - 2) {
    machine.temperatureAlarm = false;
  }
  if (!machine.vibrationAlarm && machine.vibration >= VIBRATION_LIMIT) {
    machine.vibrationAlarm = true;
    log(plant, spec.machineId, "warning", `${spec.name} vibration high, ${machine.vibration.toFixed(1)} mm/s`);
  } else if (machine.vibrationAlarm && machine.vibration < VIBRATION_LIMIT - 0.3) {
    machine.vibrationAlarm = false;
  }

  updateHealth(plant, machine);

  const scheduled = spec.machineId === DEMO_INCIDENT.machineId && plant.t % DEMO_INCIDENT.every === DEMO_INCIDENT.at;
  if (scheduled && !stopped && !machine.condition) {
    machine.condition = "coolant";
    log(plant, spec.machineId, "warning", `${spec.name} coolant flow lost`);
  }

  if (running) {
    // Unprompted incidents, more likely the riskier the machine is running.
    const incidentChance = 1.2e-5 + 9e-4 * Math.max(0, machine.risk - 0.42);
    const roll = random(plant);
    if (!machine.condition && roll < incidentChance) {
      machine.condition = machine.temperature - spec.nominalTemperature > machine.vibration * 4 ? "coolant" : "bearing";
    } else if (roll > 1 - 8e-6) {
      trip(plant, machine, "jam");
    } else if (machine.wear >= 0.92) {
      startService(plant, machine, PLANNED_SERVICE_SECONDS, `Planned maintenance on ${spec.name}`);
    }
  }
}

export function stepPlant(plant: PlantState) {
  plant.t += 1;
  for (const line of lineIds) {
    const flow = lineFlow[line];
    // Downstream first, so a part can move into a slot freed in the same second.
    for (let position = flow.length - 1; position >= 0; position -= 1) {
      const machine = machineById(plant, flow[position]);
      if (machine) stepMachine(plant, machine, line, position);
    }
  }
}

/** Replay a shift from its start up to the given wall-clock time. */
export function simulateUntil(now: number, plant?: PlantState) {
  const shift = shiftAt(now);
  const state = plant && plant.shiftIndex === shift.index ? plant : createPlant(shift.index);
  const target = Math.min(SHIFT_SECONDS, Math.floor((now - shift.start) / 1000));
  while (state.t < target) stepPlant(state);
  return state;
}

// Interventions from the phone or laptop. They apply to this device's copy of the plant.

export function startCondition(plant: PlantState, machineId: string, condition: Condition) {
  const machine = machineById(plant, machineId);
  if (!machine || machine.state === "fault" || machine.state === "maintenance") return;
  machine.condition = condition;
  log(
    plant,
    machine.spec.machineId,
    "warning",
    condition === "coolant" ? `${machine.spec.name} coolant flow lost` : `${machine.spec.name} spindle bearing degrading`,
  );
}

export function jamMachine(plant: PlantState, machineId: string) {
  const machine = machineById(plant, machineId);
  if (!machine || machine.state === "fault" || machine.state === "maintenance") return;
  trip(plant, machine, "jam");
}

/** Isolate a machine for a guided repair. It stays down until the repair completes or is cancelled. */
export function lockOut(plant: PlantState, machineId: string) {
  const machine = machineById(plant, machineId);
  if (!machine || (machine.state === "maintenance" && machine.serviceUntil === null)) return;
  const reason = machine.fault ?? machine.condition;
  machine.state = "maintenance";
  machine.serviceUntil = null;
  machine.condition = null;
  // The fault stays recorded until the repair is signed off.
  if (reason === "coolant") machine.fault = "overheat";
  else if (reason === "bearing") machine.fault = "bearing";
  log(plant, machine.spec.machineId, "info", `${machine.spec.name} locked out for repair`);
}

export function releaseLockout(plant: PlantState, machineId: string) {
  const machine = machineById(plant, machineId);
  if (!machine || machine.state !== "maintenance" || machine.serviceUntil !== null) return;
  if (machine.fault) {
    machine.state = "fault";
    machine.faultAt = plant.t;
  } else {
    machine.state = "running";
  }
  log(plant, machine.spec.machineId, "info", `${machine.spec.name} lockout removed without repair`);
}

export function completeRepair(plant: PlantState, machineId: string) {
  const machine = machineById(plant, machineId);
  if (!machine) return;
  startService(plant, machine, GUIDED_REPAIR_SERVICE_SECONDS, `Guided repair completed on ${machine.spec.name}, restarting`);
  // The procedure has the technician wait for it to cool and fix the cause, so it restarts serviced.
  machine.wear = 0.04;
  machine.temperature = heatFromWear(machine.spec, machine.wear, 1) - 6;
  machine.vibration = 0.2;
  machine.temperatureAlarm = false;
  machine.vibrationAlarm = false;
}

export function setSpeed(plant: PlantState, machineId: string, speed: number) {
  const machine = machineById(plant, machineId);
  if (!machine) return;
  machine.speed = clamp(speed, MIN_SPEED, MAX_SPEED);
}
