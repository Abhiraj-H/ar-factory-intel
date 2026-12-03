import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calibration } from "./data/calibration.ts";
import { machineSpecs } from "./plant.ts";
import { faultSample, healthySample, recordings } from "./recordings.ts";
import { createPlant, jamMachine, machineById, startCondition, stepPlant } from "./sim/engine.ts";

const run = (plant: ReturnType<typeof createPlant>, seconds: number) => {
  for (let i = 0; i < seconds; i++) stepPlant(plant);
};

describe("recordings", () => {
  for (const recording of Object.values(recordings)) {
    it(`${recording.id} has complete, finite series and sensible limits`, () => {
      assert.equal(recording.temperature.length, recording.vibration.length);
      assert.ok(recording.temperature.every(Number.isFinite) && recording.vibration.every(Number.isFinite));
      const { temperature } = recording.channels;
      assert.ok(temperature.low < temperature.alarm && temperature.alarm < (temperature.trip ?? Infinity));
      assert.ok(recording.healthy[1] <= recording.temperature.length && recording.fault[1] <= recording.temperature.length);
    });

    it(`${recording.id} normal running stays below the trip level and its failure reaches it`, () => {
      const trip = recording.channels.temperature.trip!;
      for (let t = 0; t < 8 * 3600; t += 37) assert.ok(healthySample(recording, 3, t).temperature < trip, `t=${t}`);
      const span = ((recording.fault[1] - recording.fault[0]) * recording.stepSeconds) / recording.faultSpeedup;
      let peak = -Infinity;
      for (let t = 0; t < span; t += 1) peak = Math.max(peak, faultSample(recording, t).temperature);
      assert.ok(peak >= trip, `peak ${peak} below trip ${trip}`);
    });
  }

  it("replays the same readings on every device", () => {
    for (const recording of Object.values(recordings)) {
      assert.deepEqual(healthySample(recording, 61000, 1234), healthySample(recording, 61000, 1234));
    }
  });

  it("fits a coolant-loss time constant of tens of minutes from the rig", () => {
    assert.ok(calibration.coolantLossTau > 600 && calibration.coolantLossTau < 3600);
    assert.ok(calibration.runningTau < calibration.stoppedTau);
  });
});

describe("recorded machines in the plant", () => {
  const recorded = machineSpecs.filter((spec) => spec.recording);

  for (const spec of recorded) {
    it(`${spec.machineId} reads its recording, and its recorded failure trips it within a minute`, () => {
      const plant = createPlant(61003);
      run(plant, 300);
      const machine = machineById(plant, spec.machineId)!;
      const expected = healthySample(recordings[spec.recording!], plant.shiftIndex, plant.t);
      assert.ok(Math.abs(machine.temperature - expected.temperature) < 1e-9);

      startCondition(plant, spec.machineId, "bearing");
      assert.equal(machine.condition, null, "a recording without a bearing failure cannot develop one");
      startCondition(plant, spec.machineId, "coolant");
      let seconds = 0;
      while (machine.state !== "fault" && seconds < 120) { stepPlant(plant); seconds++; }
      assert.equal(machine.fault, "overheat");
      assert.ok(seconds < 60, `took ${seconds}s`);
    });
  }

  it("keeps the air compressor out of the parts count and still runs it", () => {
    const plant = createPlant(61004);
    run(plant, 600);
    const compressor = machineById(plant, "MACHINE-10")!;
    assert.equal(compressor.good, 0);
    assert.equal(compressor.state, "running");
    jamMachine(plant, "MACHINE-10");
    assert.equal(compressor.state, "fault");
  });
});
