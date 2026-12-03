import { percent } from "./format.ts";
import { abnormalChannels, channelsFor, formatReading, recordingFor } from "./recordings.ts";
import type { MachineSnapshot } from "./sim/snapshot.ts";

export type Severity = "critical" | "warning" | "service" | "normal";

const faultText = {
  overheat: "Tripped on over-temperature",
  bearing: "Tripped on high vibration",
  jam: "Stopped: part jammed",
} as const;

/** One plain-language line on what is wrong with a machine, and how urgent it is. */
export function alarmOf(machine: MachineSnapshot): { severity: Severity; text: string } {
  if (machine.state === "fault") return { severity: "critical", text: faultText[machine.fault ?? "jam"] };
  if (machine.state === "maintenance") {
    return {
      severity: "service",
      text: machine.serviceSecondsLeft === null ? "Locked out for repair" : `In service, back in ${Math.ceil(machine.serviceSecondsLeft / 60)} min`,
    };
  }
  const channels = channelsFor(machine.machineId);
  const recording = recordingFor(machine.machineId);
  if (machine.condition === "coolant") {
    const what = recording ? recording.faultAlarm : "Coolant flow lost";
    return { severity: "critical", text: `${what}, ${formatReading(channels.temperature, machine.temperature)} and rising` };
  }
  if (machine.condition === "bearing") return { severity: "critical", text: `Bearing degrading, ${formatReading(channels.vibration, machine.vibration)} and rising` };
  const readings = abnormalChannels(machine.machineId, machine.temperature, machine.vibration);
  if (machine.status === "critical") {
    return { severity: "critical", text: readings.length ? `${readings.join(" and ")} above limit` : `Failure risk ${percent(machine.risk)}` };
  }
  if (machine.status === "attention") {
    return { severity: "warning", text: readings.length ? `${readings.join(" and ")} above limit` : `Failure risk ${percent(machine.risk)}, schedule service` };
  }
  return { severity: "normal", text: machine.state === "running" ? "Running normally" : machine.state === "starved" ? "Waiting for parts" : "Output blocked downstream" };
}

export const severityRank: Record<Severity, number> = { critical: 0, warning: 1, service: 2, normal: 3 };

export const stateText: Record<MachineSnapshot["state"], string> = {
  running: "Running",
  starved: "Starved",
  blocked: "Blocked",
  fault: "Fault",
  maintenance: "Locked out",
};
