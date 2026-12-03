"use client";

import Link from "next/link";
import { Box, OctagonAlert, Tag, TriangleAlert, Wrench } from "lucide-react";
import { Gauge } from "./Gauge";
import { alarmOf, stateText } from "@/lib/alarms";
import type { Severity } from "@/lib/alarms";
import { count, percent } from "@/lib/format";
import { specFor } from "@/lib/plant";
import { channelsFor, formatReading, gaugeScale, recordingFor } from "@/lib/recordings";
import type { Channel } from "@/lib/recordings";
import { ATTENTION_RISK, CRITICAL_RISK } from "@/lib/risk";
import { useMachine } from "@/lib/sim/store";
import type { MachineSnapshot } from "@/lib/sim/snapshot";

/** A reading against its own channel's scale and alarm level. */
export function ReadingField({ channel, value }: { channel: Channel; value: number | null }) {
  return (
    <Field label={channel.label} value={value === null ? "—" : formatReading(channel, value)} alarm={value !== null && value >= channel.alarm}>
      <Gauge value={value === null ? null : gaugeScale(channel, value)} limit={gaugeScale(channel, channel.alarm)} label={`${channel.label}, limit ${channel.alarm} ${channel.unit}`} />
    </Field>
  );
}

/** Marks a machine whose readings come from a real recording, with the dataset it replays. */
export function RecordedBadge({ machineId }: { machineId: string }) {
  const recording = recordingFor(machineId);
  if (!recording) return null;
  return (
    <a className="recorded-badge stamp" href={recording.url} target="_blank" rel="noreferrer" title={recording.citation}>
      Real data · {recording.title}
    </a>
  );
}

export const severityIcon: Record<Severity, typeof OctagonAlert | null> = {
  critical: OctagonAlert,
  warning: TriangleAlert,
  service: Wrench,
  normal: null,
};

export function SeverityBand({ machine }: { machine: MachineSnapshot | null }) {
  if (!machine) return null;
  const alarm = alarmOf(machine);
  const Icon = severityIcon[alarm.severity];
  if (!Icon) return null;
  return (
    <p className="plate-band" data-severity={alarm.severity}>
      <Icon size={16} strokeWidth={2.4} aria-hidden="true" />
      <span>{alarm.text}</span>
    </p>
  );
}

export function StateChip({ machine }: { machine: MachineSnapshot | null }) {
  return (
    <span className="state-chip" data-state={machine?.state ?? "unknown"}>
      <i aria-hidden="true" />
      {machine ? stateText[machine.state] : "Connecting"}
    </span>
  );
}

export function Field({ label, value, note, alarm, wide, children }: { label: string; value: string; note?: string; alarm?: boolean; wide?: boolean; children?: React.ReactNode }) {
  return (
    <div className="field" data-alarm={alarm || undefined} data-wide={wide || undefined}>
      <dt>{label}</dt>
      <dd>
        <span className="field-value">{value}</span>
        {note && <small>{note}</small>}
      </dd>
      {children}
    </div>
  );
}

/** The five readings every plate carries, ruled like the fields on a rating plate. */
export function MachineFields({ machine, machineId }: { machine: MachineSnapshot | null; machineId: string }) {
  const m = machine;
  const channels = channelsFor(machineId);
  const utility = specFor(machineId)?.line === null;
  return (
    <dl className="plate-fields">
      {utility ? (
        <Field label="Availability" value={m ? percent(m.availability) : "—"} note="this shift" wide>
          <Gauge value={m?.availability ?? null} mark={0.95} label="Availability this shift" />
        </Field>
      ) : (
        <>
      <Field label="Good parts" value={m ? count(m.good) : "—"} note={m ? `of ${count(m.targetToDate)} due` : undefined}>
        <Gauge value={m ? m.good / Math.max(1, m.targetToDate * 1.25) : null} mark={0.8} label="Good parts against target" />
      </Field>
      <Field label="OEE" value={m ? percent(m.oee) : "—"} note={m ? `A ${percent(m.availability)} · P ${percent(m.performance)} · Q ${percent(m.quality)}` : undefined}>
        <Gauge value={m?.oee ?? null} mark={0.85} label="OEE against 85% world-class" />
      </Field>
        </>
      )}
      <ReadingField channel={channels.temperature} value={m ? m.temperature : null} />
      <ReadingField channel={channels.vibration} value={m ? m.vibration : null} />
      <Field label="Failure risk" value={m ? percent(m.risk) : "—"} note="next 24 h" alarm={m?.status === "critical"} wide>
        <Gauge value={m?.risk ?? null} warn={ATTENTION_RISK} limit={CRITICAL_RISK} label="Failure risk with warning and alarm thresholds" />
      </Field>
    </dl>
  );
}

/** A machine's asset plate on the plant board. */
export function MachinePlate({ machineId }: { machineId: string }) {
  const machine = useMachine(machineId);
  const spec = specFor(machineId);
  if (!spec) return null;
  const severity = machine ? alarmOf(machine).severity : "normal";
  return (
    <article className="plate machine-plate" data-severity={severity} aria-labelledby={`${spec.machineId}-name`}>
      <SeverityBand machine={machine} />
      <header className="plate-head">
        <div>
          <h3 id={`${spec.machineId}-name`}>{spec.name}</h3>
          <p className="stamp">
            {spec.machineId} · {spec.model}
          </p>
        </div>
        <StateChip machine={machine} />
      </header>
      <MachineFields machine={machine} machineId={machineId} />
      <RecordedBadge machineId={machineId} />
      <footer className="plate-foot">
        <span className="stamp">
          S/N {spec.serial} · {spec.year} · {spec.ratedPower}
        </span>
        <span className="plate-links">
          <Link href={`/twin/${spec.machineId}`}>
            <Box size={15} aria-hidden="true" />
            3D twin
          </Link>
          <Link href={`/marker/${spec.machineId}`}>
            <Tag size={15} aria-hidden="true" />
            Tag
          </Link>
        </span>
      </footer>
    </article>
  );
}
