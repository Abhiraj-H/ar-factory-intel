import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEMO_INCIDENT,
  SHIFT_SECONDS,
  completeRepair,
  createPlant,
  machineById,
  shiftAt,
  simulateUntil,
  startCondition,
  stepPlant,
} from "./engine.ts";
import { snapshotOf } from "./snapshot.ts";

const run = (plant: ReturnType<typeof createPlant>, seconds: number) => {
  for (let i = 0; i < seconds; i++) stepPlant(plant);
};

describe("shift clock", () => {
  it("starts shifts at 06:00, 14:00 and 22:00 IST", () => {
    const at = (iso: string) => new Date(shiftAt(Date.parse(iso)).start).toISOString();
    assert.equal(at("2026-10-22T07:15:00+05:30"), "2026-10-22T00:30:00.000Z");
    assert.equal(at("2026-10-22T21:59:00+05:30"), "2026-10-22T08:30:00.000Z");
    assert.equal(at("2026-10-23T03:00:00+05:30"), "2026-10-22T16:30:00.000Z");
    assert.equal(shiftAt(Date.parse("2026-10-22T07:15:00+05:30")).name, "Shift 1");
  });
});

describe("plant simulation", () => {
  it("is deterministic, so every device sees the same plant", () => {
    const now = Date.parse("2026-10-22T11:42:17+05:30");
    assert.deepEqual(snapshotOf(simulateUntil(now)), snapshotOf(simulateUntil(now)));
  });

  it("keeps OEE components between 0 and 1 for a whole shift", () => {
    const plant = createPlant(61000);
    run(plant, SHIFT_SECONDS);
    for (const machine of snapshotOf(plant).machines) {
      for (const value of [machine.availability, machine.performance, machine.quality, machine.oee]) {
        assert.ok(value >= 0 && value <= 1, `${machine.machineId} ${value}`);
      }
      // Utilities make no parts.
      if (machine.line !== null) assert.ok(machine.good > 1000, `${machine.machineId} produced ${machine.good}`);
    }
  });

  it("conserves parts on every line", () => {
    const plant = createPlant(61001);
    const initialBuffered = Object.fromEntries(
      Object.entries(plant.buffers).map(([line, buffers]) => [line, buffers.reduce((a, b) => a + b, 0)]),
    );
    run(plant, 3600);
    for (const line of snapshotOf(plant).lines) {
      const machines = line.flow.map((id) => machineById(plant, id)!);
      const first = machines[0];
      // Parts the first machine pulled from raw stock, plus what was queued at the start...
      const entered = first.good + first.scrap + (first.holding ? 1 : 0) + initialBuffered[line.id];
      // ...must equal what shipped, was scrapped anywhere, or is still on the line.
      const scrapped = machines.reduce((total, machine) => total + machine.scrap, 0);
      const onLine = line.buffers.reduce((a, b) => a + b, 0) + machines.filter((machine) => machine.holding).length;
      assert.equal(entered, line.shipped + scrapped + onLine, `line ${line.id}`);
    }
  });

  it("runs the scheduled demo incident on the same machine at the same moment every shift", () => {
    for (const shift of [61000, 61001, 61002]) {
      const plant = createPlant(shift);
      run(plant, DEMO_INCIDENT.every + DEMO_INCIDENT.at + 60);
      const machine = machineById(plant, DEMO_INCIDENT.machineId)!;
      assert.ok(machine.state === "fault" || machine.condition === "coolant", `shift ${shift}: ${machine.state}`);
      assert.equal(machine.status, "critical");
    }
  });

  it("lets a coolant failure overheat and trip the machine, then repair restores it", () => {
    const plant = createPlant(61002);
    run(plant, 120);
    startCondition(plant, "MACHINE-03", "coolant");
    const laser = machineById(plant, "MACHINE-03")!;
    let seconds = 0;
    while (laser.state !== "fault" && seconds < 120) { stepPlant(plant); seconds++; }
    assert.equal(laser.state, "fault");
    assert.equal(laser.fault, "overheat");
    assert.equal(laser.status, "critical");
    assert.ok(seconds < 60, `took ${seconds}s to trip`);

    completeRepair(plant, "MACHINE-03");
    run(plant, 20);
    assert.notEqual(laser.state, "fault");
    assert.notEqual(laser.state, "maintenance");
    assert.ok(laser.wear < 0.06);
    assert.ok(laser.temperature < 82, `restarted at ${laser.temperature.toFixed(1)} °C`);
    assert.equal(laser.status, "healthy");
  });
});
