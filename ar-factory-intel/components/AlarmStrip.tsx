"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { severityIcon } from "./MachinePlate";
import { alarmOf, severityRank } from "@/lib/alarms";
import { usePlant } from "@/lib/sim/store";

export function AlarmStrip() {
  const plant = usePlant();
  const alarms = (plant?.machines ?? [])
    .map((machine) => ({ machine, alarm: alarmOf(machine) }))
    .filter(({ alarm }) => alarm.severity !== "normal")
    .sort((a, b) => severityRank[a.alarm.severity] - severityRank[b.alarm.severity] || b.machine.risk - a.machine.risk);

  return (
    <section className="plate alarm-strip" aria-labelledby="alarms-title">
      <header className="panel-head">
        <h2 id="alarms-title">Active alarms</h2>
        <span className="count-badge" data-alarm={alarms.length > 0 || undefined}>{plant ? alarms.length : "–"}</span>
      </header>
      {!plant ? (
        <p className="panel-empty">Connecting to the plant…</p>
      ) : alarms.length === 0 ? (
        <p className="panel-empty">
          <Check size={18} aria-hidden="true" /> All {plant.machines.length} machines are inside their limits.
        </p>
      ) : (
        <ul className="alarm-list">
          {alarms.map(({ machine, alarm }) => {
            const Icon = severityIcon[alarm.severity];
            return (
              <li key={machine.machineId} data-severity={alarm.severity}>
                {Icon && <Icon size={18} strokeWidth={2.4} aria-hidden="true" />}
                <span className="alarm-machine">
                  <strong>{machine.name}</strong>
                  <span className="stamp">{machine.machineId}</span>
                </span>
                <span className="alarm-text">{alarm.text}</span>
                <Link href={`/twin/${machine.machineId}`}>Inspect</Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
