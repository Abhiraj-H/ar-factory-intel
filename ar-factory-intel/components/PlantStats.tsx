"use client";

import { Gauge } from "./Gauge";
import { count, elapsed, percent, plantClock } from "@/lib/format";
import { usePlant } from "@/lib/sim/store";

export function PlantStats() {
  const plant = usePlant();
  const totals = plant?.totals;
  return (
    <dl className="plant-stats">
      <div className="plant-stat">
        <dt>{plant?.shiftName ?? "Shift"} elapsed</dt>
        <dd>
          {plant ? elapsed(plant.t) : "--:--"}
          <small>of 08:00</small>
        </dd>
        <Gauge value={plant?.shiftProgress ?? null} label="Shift progress" />
      </div>
      <div className="plant-stat">
        <dt>Plant OEE</dt>
        <dd>{totals ? percent(totals.oee) : "—"}</dd>
        <Gauge value={totals?.oee ?? null} mark={0.85} label="Plant OEE against 85% world-class" />
      </div>
      <div className="plant-stat">
        <dt>Good parts</dt>
        <dd>
          {totals ? count(totals.good) : "—"}
          <small>{totals ? `of ${count(totals.targetToDate)} due` : ""}</small>
        </dd>
        <Gauge value={totals ? totals.good / Math.max(1, totals.targetToDate * 1.25) : null} mark={0.8} label="Good parts against target" />
      </div>
      <div className="plant-stat" data-alarm={totals && totals.alarms > 0 ? true : undefined}>
        <dt>Alarms</dt>
        <dd>
          {totals ? totals.alarms : "—"}
          <small>{totals ? `${totals.stopped} stopped` : ""}</small>
        </dd>
      </div>
      <div className="plant-stat">
        <dt>Plant time</dt>
        <dd>
          {plant ? plantClock(plant.shiftStart, plant.t) : "--:--"}
          <small>IST</small>
        </dd>
      </div>
    </dl>
  );
}
