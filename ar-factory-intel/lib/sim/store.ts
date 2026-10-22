"use client";

import { useSyncExternalStore } from "react";
import {
  completeRepair,
  jamMachine,
  lockOut,
  machineById,
  releaseLockout,
  setSpeed,
  simulateUntil,
  startCondition,
} from "./engine.ts";
import type { Condition, MachineRuntime, PlantState } from "./engine.ts";
import { repairReason } from "./procedures.ts";
import type { RepairReason } from "./procedures.ts";
import { snapshotOf } from "./snapshot.ts";
import type { MachineSnapshot, PlantSnapshot } from "./snapshot.ts";

/** A guided repair in progress: which machine, why, and which step the technician is on. */
export type RepairGuide = { machineId: string; reason: RepairReason; step: number };

type StoreState = { plant: PlantSnapshot; guide: RepairGuide | null };

let plant: PlantState | null = null;
let state: StoreState | null = null;
let guide: RepairGuide | null = null;
let lastStepAt = 0;
let timer: number | undefined;
const listeners = new Set<() => void>();

function publish() {
  if (!plant) return;
  state = { plant: snapshotOf(plant), guide };
  listeners.forEach((listener) => listener());
}

function ensurePlant() {
  if (plant) return plant;
  plant = simulateUntil(Date.now());
  lastStepAt = plant.shiftStart + plant.t * 1000;
  state = { plant: snapshotOf(plant), guide };
  return plant;
}

function tick() {
  const current = ensurePlant();
  const before = current.t;
  const shift = current.shiftIndex;
  plant = simulateUntil(Date.now(), current);
  if (plant.t !== before || plant.shiftIndex !== shift) {
    lastStepAt = plant.shiftStart + plant.t * 1000;
    publish();
  }
}

function subscribe(listener: () => void) {
  ensurePlant();
  listeners.add(listener);
  if (timer === undefined) timer = window.setInterval(tick, 250);
  return () => {
    listeners.delete(listener);
    if (!listeners.size && timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

const getSnapshot = () => {
  ensurePlant();
  return state;
};

// Live values only exist in the browser; the server renders the static plate and placeholders.
const getServerSnapshot = () => null;

export function usePlantStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function usePlant(): PlantSnapshot | null {
  return usePlantStore()?.plant ?? null;
}

export function useMachine(machineId: string): MachineSnapshot | null {
  return usePlant()?.machines.find((machine) => machine.machineId === machineId) ?? null;
}

export function useRepairGuide(): RepairGuide | null {
  return usePlantStore()?.guide ?? null;
}

function act(change: (current: PlantState) => void) {
  change(ensurePlant());
  publish();
}

export const plantActions = {
  startCondition: (machineId: string, condition: Condition) =>
    act((current) => startCondition(current, machineId, condition)),
  jam: (machineId: string) => act((current) => jamMachine(current, machineId)),
  setSpeed: (machineId: string, speed: number) => act((current) => setSpeed(current, machineId, speed)),
  beginRepair: (machineId: string) => {
    const machine = machineById(ensurePlant(), machineId);
    if (!machine) return;
    guide = { machineId: machine.spec.machineId, reason: repairReason(machine.fault, machine.condition), step: 0 };
    publish();
  },
  setRepairStep: (step: number) => {
    if (!guide) return;
    const { machineId } = guide;
    guide = { ...guide, step };
    // Leaving the first step means the technician has isolated the machine.
    if (step > 0) act((current) => lockOut(current, machineId));
    else publish();
  },
  finishRepair: () => {
    if (!guide) return;
    const { machineId } = guide;
    guide = null;
    act((current) => completeRepair(current, machineId));
  },
  cancelRepair: () => {
    if (!guide) return;
    const { machineId } = guide;
    guide = null;
    act((current) => releaseLockout(current, machineId));
  },
};

/**
 * Per-frame access for the 3D twins, outside React. `fraction` is how far plant time has moved
 * past the last whole-second step, so animation can interpolate smoothly between steps.
 */
export function readFrame(machineId: string): { machine: MachineRuntime; fraction: number } | null {
  const current = ensurePlant();
  const machine = machineById(current, machineId);
  if (!machine) return null;
  return { machine, fraction: Math.min(1, Math.max(0, (Date.now() - lastStepAt) / 1000)) };
}

export function readPlant() {
  return ensurePlant();
}

export function readGuide() {
  return guide;
}
