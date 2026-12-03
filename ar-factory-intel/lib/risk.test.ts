import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  abnormalReadings,
  calculateFailureProbability,
  statusFromProbability,
} from "./risk.ts";
import { channelsFor } from "./recordings.ts";
import type { Machine } from "./types";

const machines: Machine[] = JSON.parse(
  readFileSync(new URL("./machines.json", import.meta.url), "utf8"),
);

describe("calculateFailureProbability", () => {
  it("is zero for a cool, still, perfectly efficient machine", () => {
    assert.equal(calculateFailureProbability(45, 0.5, 1), 0);
  });

  it("saturates at one when every factor is at its worst", () => {
    assert.equal(calculateFailureProbability(200, 20, 0), 1);
  });

  it("weights temperature, vibration and OEE 40/30/30", () => {
    // Each factor is exactly half-way through its normalised range.
    assert.equal(calculateFailureProbability(70, 3.25, 0.5), 0.5);
  });
});

describe("statusFromProbability", () => {
  it("maps thresholds to statuses", () => {
    assert.equal(statusFromProbability(0.34), "healthy");
    assert.equal(statusFromProbability(0.35), "attention");
    assert.equal(statusFromProbability(0.57), "attention");
    assert.equal(statusFromProbability(0.58), "critical");
  });
});

describe("abnormalReadings", () => {
  it("lists only the readings at or above their limits", () => {
    assert.deepEqual(abnormalReadings(60, 2), []);
    assert.deepEqual(abnormalReadings(82, 2), ["Temperature"]);
    assert.deepEqual(abnormalReadings(60, 4.4), []);
    assert.deepEqual(abnormalReadings(60, 4.5), ["Vibration"]);
    assert.deepEqual(abnormalReadings(90, 5), ["Temperature", "Vibration"]);
  });
});

describe("demo dataset", () => {
  for (const machine of machines) {
    it(`${machine.machineId} stores a risk score and status that match the model`, () => {
      const expected = calculateFailureProbability(machine.temperature, machine.vibration, machine.oee, channelsFor(machine.machineId));
      assert.equal(machine.failureProbability, expected);
      assert.equal(machine.status, statusFromProbability(expected));
      assert.equal(machine.history.length, 14);
    });
  }
});
