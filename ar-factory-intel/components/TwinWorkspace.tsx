"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Move3d, Rotate3d } from "lucide-react";
import { AlarmStrip } from "./AlarmStrip";
import { EventLog } from "./EventLog";
import { HistoryChart } from "./HistoryChart";
import { MachineFields, RecordedBadge, SeverityBand, StateChip } from "./MachinePlate";
import { FaultButtons, RepairPanel, SpeedControl } from "./MachineControls";
import { TwinViewer } from "./TwinViewer";
import { alarmOf } from "@/lib/alarms";
import { count, percent } from "@/lib/format";
import { PLANT_MARKER_ID } from "@/lib/markers";
import { lineFlow, lineIds, lineNames, locationOf, machineSpecs, specFor, utilityIds } from "@/lib/plant";
import { recordingFor } from "@/lib/recordings";
import { useMachine, usePlant } from "@/lib/sim/store";

export function TwinWorkspace({ targetId }: { targetId: string }) {
  const router = useRouter();
  const plant = usePlant();
  const isPlant = targetId === PLANT_MARKER_ID;
  const spec = specFor(targetId);
  const select = useCallback((machineId: string) => router.push(`/twin/${machineId}`), [router]);

  return (
    <main className="twin-page">
      <nav className="twin-tabs" aria-label="Choose a twin">
        <Link href={`/twin/${PLANT_MARKER_ID}`} aria-current={isPlant ? "page" : undefined}>
          Whole plant
        </Link>
        {machineSpecs.map((machine) => {
          const live = plant?.machines.find((item) => item.machineId === machine.machineId);
          return (
            <Link key={machine.machineId} href={`/twin/${machine.machineId}`} aria-current={machine.machineId === targetId ? "page" : undefined}>
              <i data-severity={live ? alarmOf(live).severity : undefined} aria-hidden="true" />
              {machine.machineId.slice(-2)} {machine.name}
            </Link>
          );
        })}
      </nav>

      <div className="twin-stage">
        <div className="viewer">
          <TwinViewer targetId={targetId} onSelect={isPlant ? select : undefined} />
          <div className="viewer-caption plate">
            <h1>{isPlant ? "Plant 04 floor" : spec?.name}</h1>
            <p className="stamp">{isPlant ? `${lineIds.length} lines · ${machineSpecs.length} machines · live` : `${spec?.machineId} · ${spec ? locationOf(spec) : ""} · ${spec?.recording ? "real recorded data" : "live twin"}`}</p>
          </div>
          <p className="viewer-hint stamp">
            <span><Rotate3d size={16} aria-hidden="true" /> Drag to turn</span>
            <span><Move3d size={16} aria-hidden="true" /> Scroll to zoom</span>
            {isPlant && <span>Click a machine to open it</span>}
          </p>
        </div>
      </div>

      <div className="twin-side">{isPlant ? <PlantSide /> : <MachineSide machineId={targetId} />}</div>
    </main>
  );
}

function MachineSide({ machineId }: { machineId: string }) {
  const machine = useMachine(machineId);
  const spec = specFor(machineId);
  if (!spec) return null;
  const severity = machine ? alarmOf(machine).severity : "normal";
  const recording = recordingFor(machineId);
  return (
    <>
      <article className="plate" data-severity={severity} aria-label={`${spec.name} live readings`}>
        <SeverityBand machine={machine} />
        <header className="plate-head">
          <div>
            <h2 className="visually-hidden">{spec.name} readings</h2>
            <p className="stamp">{spec.model} · S/N {spec.serial}</p>
            <p className="stamp">{spec.year} · {spec.ratedPower}</p>
          </div>
          <StateChip machine={machine} />
        </header>
        <MachineFields machine={machine} machineId={machineId} />
        <RecordedBadge machineId={machineId} />
      </article>

      {machine && (
        <section className="plate" aria-label="Simulation and repair">
          <div className="plate-section">
            <h3>Simulate a fault</h3>
            <p>
              {recording
                ? `Replays the failure in the real recording, ${recording.faultSpeedup}× faster than it happened. Watch the readings climb, the stack light, then a trip.`
                : "Watch the twin react: heat glow and smoke, shaking, the stack light, then a trip."}
            </p>
            <FaultButtons machine={machine} />
          </div>
          {!recording && (
            <div className="plate-section">
              <h3>What if it ran faster?</h3>
              <p>Higher speed makes more parts and more heat and wear, so risk climbs.</p>
              <SpeedControl machine={machine} />
            </div>
          )}
          <div className="plate-section">
            <RepairPanel machine={machine} />
          </div>
        </section>
      )}

      <section className="plate" aria-labelledby="history-title">
        <header className="panel-head">
          <h2 id="history-title">{recording ? "Recorded history" : "Last 14 days"}</h2>
          <span className="stamp">{recording?.id === "hydraulic" ? "Whole rig experiment, 14 blocks" : recording ? "Daily means, real dates" : "Daily readings"}</span>
        </header>
        <div className="plate-section">
          <HistoryChart machineId={machineId} />
        </div>
      </section>
    </>
  );
}

function PlantSide() {
  const plant = usePlant();
  return (
    <>
      <AlarmStrip />
      <section className="plate" aria-labelledby="lines-title">
        <header className="panel-head">
          <h2 id="lines-title">Lines and utilities</h2>
          <span className="stamp">{plant ? `${count(plant.totals.good)} good parts` : ""}</span>
        </header>
        <ul className="line-summary">
          {lineIds.map((line) => {
            const snapshot = plant?.lines.find((item) => item.id === line);
            const machines = plant?.machines.filter((machine) => lineFlow[line].includes(machine.machineId)) ?? [];
            const oee = machines.length ? machines.reduce((total, machine) => total + machine.oee, 0) / machines.length : null;
            return (
              <li key={line}>
                <span className="line-letter" aria-hidden="true">{line}</span>
                <span>
                  <strong>Line {line} · {lineNames[line]}</strong>
                  <span className="stamp">OEE {oee === null ? "—" : percent(oee)}</span>
                </span>
                <span className="count-figure">
                  {snapshot ? count(snapshot.shipped) : "—"}
                  <span className="stamp"> shipped</span>
                </span>
              </li>
            );
          })}
          {utilityIds.map((machineId) => {
            const machine = plant?.machines.find((item) => item.machineId === machineId);
            return (
              <li key={machineId}>
                <span className="line-letter" aria-hidden="true">U</span>
                <span>
                  <strong>{specFor(machineId)?.name}</strong>
                  <span className="stamp">Availability {machine ? percent(machine.oee) : "—"}</span>
                </span>
                <span className="count-figure">
                  <span className="stamp">utility</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <EventLog limit={12} />
    </>
  );
}
