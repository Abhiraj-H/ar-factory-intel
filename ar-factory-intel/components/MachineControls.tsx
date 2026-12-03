"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Cog, Hand, Snowflake, Wrench, X } from "lucide-react";
import { alarmOf } from "@/lib/alarms";
import { MAX_SPEED, MIN_SPEED } from "@/lib/sim/engine";
import { repairSteps, repairTitle } from "@/lib/sim/procedures";
import { recordingFor } from "@/lib/recordings";
import { plantActions, useRepairGuide } from "@/lib/sim/store";
import type { MachineSnapshot } from "@/lib/sim/snapshot";

const faults = [
  { id: "coolant", label: "Coolant failure", detail: "Temperature climbs until the machine trips", Icon: Snowflake },
  { id: "bearing", label: "Bearing wear", detail: "Vibration builds until it trips", Icon: Cog },
  { id: "jam", label: "Part jam", detail: "Stops the machine at once", Icon: Hand },
] as const;

export function FaultButtons({ machine, layout = "row", onDone }: { machine: MachineSnapshot; layout?: "row" | "menu"; onDone?: () => void }) {
  const busy = machine.state === "fault" || machine.state === "maintenance" || machine.condition !== null;
  // A recorded machine offers the failure its recording holds, plus a jam, which needs no sensor data.
  const recording = recordingFor(machine.machineId);
  const available = recording
    ? [{ id: "coolant" as const, label: recording.faultLabel, detail: recording.faultDetail, Icon: Snowflake }, faults[2]]
    : faults;
  return (
    <div className={layout === "menu" ? "fault-menu" : "control-row"}>
      {available.map(({ id, label, detail, Icon }) => (
        <button
          key={id}
          type="button"
          className="button button-quiet"
          disabled={busy}
          title={detail}
          onClick={() => {
            if (id === "jam") plantActions.jam(machine.machineId);
            else plantActions.startCondition(machine.machineId, id);
            onDone?.();
          }}
        >
          <Icon size={17} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

export function SpeedControl({ machine }: { machine: MachineSnapshot }) {
  const id = `speed-${machine.machineId}`;
  const stopped = machine.state === "fault" || machine.state === "maintenance";
  if (machine.recorded) return <p className="stamp control-note">Speed is fixed: this machine replays a real recording.</p>;
  return (
    <div className="speed-control">
      <label className="stamp" htmlFor={id}>Speed</label>
      <input
        id={id}
        type="range"
        min={MIN_SPEED * 100}
        max={MAX_SPEED * 100}
        step={5}
        value={Math.round(machine.speed * 100)}
        disabled={stopped}
        onChange={(event) => plantActions.setSpeed(machine.machineId, Number(event.target.value) / 100)}
      />
      <output htmlFor={id}>{Math.round(machine.speed * 100)}%</output>
    </div>
  );
}

/** Start a guided repair, or walk through the one in progress step by step. */
export function RepairPanel({ machine, compact = false }: { machine: MachineSnapshot; compact?: boolean }) {
  const guide = useRepairGuide();
  const [justFinished, setJustFinished] = useState(false);
  const mine = guide?.machineId === machine.machineId;
  const alarm = alarmOf(machine);

  if (!mine) {
    const elsewhere = guide !== null;
    const needed = alarm.severity === "critical" || alarm.severity === "warning";
    if (justFinished && machine.state === "maintenance") {
      return <p className="panel-empty"><Check size={18} aria-hidden="true" /> Repair signed off. {machine.name} restarts in a few seconds.</p>;
    }
    const button = (
      <button
        type="button"
        className={`button ${needed ? "button-alarm" : "button-quiet"}${compact ? " button-small" : ""}`}
        disabled={elsewhere || (machine.state === "maintenance" && machine.serviceSecondsLeft !== null)}
        onClick={() => {
          setJustFinished(false);
          plantActions.beginRepair(machine.machineId);
        }}
      >
        <Wrench size={17} aria-hidden="true" />
        {compact ? (needed ? "Repair" : "Service") : needed ? "Guided repair" : "Guided service"}
      </button>
    );
    if (compact) return button;
    return (
      <div>
        <p>
          {needed
            ? "Follow the steps on the twin: an arrow marks each part to check."
            : "Run a preventive service walk-through. The twin marks each part to check."}
        </p>
        {button}
        {elsewhere && <p className="stamp control-note">Another repair is in progress</p>}
      </div>
    );
  }

  const steps = repairSteps(machine.kind, guide.reason);
  const last = guide.step === steps.length - 1;
  return (
    <div>
      <h3>{repairTitle[guide.reason]}</h3>
      <p className="stamp">Step {guide.step + 1} of {steps.length}</p>
      <ol className="repair-steps">
        {steps.map((step, index) => {
          if (compact && index !== guide.step) return null;
          const status = index < guide.step ? "done" : index === guide.step ? "current" : "todo";
          return (
            <li key={index} data-status={status} aria-current={status === "current" ? "step" : undefined}>
              <span className="step-mark">{status === "done" ? <Check size={14} aria-hidden="true" /> : index + 1}</span>
              <span>
                <strong>{step.title}</strong>
                {status === "current" && <p>{step.detail}</p>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="repair-actions">
        <button type="button" className="button button-quiet button-small" onClick={() => plantActions.cancelRepair()}>
          <X size={16} aria-hidden="true" />
          Cancel
        </button>
        <button type="button" className="button button-quiet button-small" disabled={guide.step === 0} onClick={() => plantActions.setRepairStep(guide.step - 1)}>
          <ChevronLeft size={16} aria-hidden="true" />
          Back
        </button>
        {last ? (
          <button
            type="button"
            className="button button-primary button-small"
            onClick={() => {
              setJustFinished(true);
              plantActions.finishRepair();
            }}
          >
            <Check size={16} aria-hidden="true" />
            Sign off and restart
          </button>
        ) : (
          <button type="button" className="button button-primary button-small" onClick={() => plantActions.setRepairStep(guide.step + 1)}>
            {guide.step === 0 ? "Locked out, next" : "Done, next"}
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
