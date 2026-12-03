import { channelsFor, formatReading } from "../recordings.ts";
import type { MachineRuntime } from "../sim/engine.ts";

export const LABEL_WIDTH = 1024;
export const LABEL_HEIGHT = 420;

// The same values as the page tokens in app/globals.css, so 3D plates match 2D ones.
const colours = {
  plate: "#e4e6e1",
  edge: "#8b908a",
  rule: "#b6bab4",
  ink: "#1b1d1c",
  muted: "#565b57",
  red: "#c4301c",
  amber: "#e0a40f",
};

export const stateLabel: Record<MachineRuntime["state"], string> = {
  running: "Running",
  starved: "Starved",
  blocked: "Blocked",
  fault: "Fault",
  maintenance: "Locked out",
};

/** The font the page loaded for plates, so 3D labels match the 2D ones. */
export function plateFont() {
  if (typeof document === "undefined") return "Arial, sans-serif";
  const family = getComputedStyle(document.body).getPropertyValue("--font-plate").trim();
  return family || "Arial, sans-serif";
}

export function drawMachineLabel(canvas: HTMLCanvasElement, machine: MachineRuntime, font = plateFont()) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const w = canvas.width;
  const h = canvas.height;
  const { spec } = machine;
  context.clearRect(0, 0, w, h);

  context.fillStyle = colours.plate;
  context.fillRect(4, 4, w - 8, h - 8);
  context.strokeStyle = colours.edge;
  context.lineWidth = 6;
  context.strokeRect(4, 4, w - 8, h - 8);
  // Fixing holes, as on a riveted rating plate.
  context.fillStyle = colours.edge;
  for (const [x, y] of [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30]]) {
    context.beginPath();
    context.arc(x, y, 7, 0, Math.PI * 2);
    context.fill();
  }

  // Severity band: thicker the worse it is.
  const fault = machine.state === "fault";
  const band = fault || machine.status === "critical" ? 64 : machine.status === "attention" ? 22 : 0;
  const bandColour = fault || machine.status === "critical" ? colours.red : colours.amber;
  let top = 48;
  if (band) {
    context.fillStyle = bandColour;
    context.fillRect(4, 4, w - 8, band);
    if (band > 40) {
      context.fillStyle = "#ffffff";
      context.font = `700 40px ${font}`;
      context.textBaseline = "middle";
      context.fillText(fault ? `FAULT · ${(machine.fault ?? "").toUpperCase()}` : machine.condition ? "ALARM · DEVELOPING FAULT" : "ALARM · HIGH RISK", 56, 4 + band / 2 + 2);
    }
    top = band + 34;
  }

  context.textBaseline = "alphabetic";
  context.fillStyle = colours.ink;
  context.font = `600 68px ${font}`;
  context.fillText(spec.name, 56, top + 62);
  context.font = `600 38px ${font}`;
  context.fillStyle = colours.muted;
  const id = `${spec.machineId} · ${spec.line ? `LINE ${spec.line}` : "UTILITY"}`;
  const channels = channelsFor(spec.machineId);
  context.fillText(id, w - 56 - context.measureText(id).width, top + 58);

  const rowTop = top + 98;
  context.strokeStyle = colours.rule;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(40, rowTop);
  context.lineTo(w - 40, rowTop);
  context.stroke();

  const fields: [label: string, value: string, alarm: boolean][] = [
    ["STATE", stateLabel[machine.state], fault],
    [channels.temperature.short.toUpperCase(), formatReading(channels.temperature, machine.temperature), machine.temperature >= channels.temperature.alarm],
    [channels.vibration.short.toUpperCase(), formatReading(channels.vibration, machine.vibration), machine.vibration >= channels.vibration.alarm],
    ["RISK", `${Math.round(machine.risk * 100)}%`, machine.status === "critical"],
  ];
  const columns = [56, 340, 560, 820];
  fields.forEach(([label, value, alarm], index) => {
    const x = columns[index];
    if (index > 0) {
      context.beginPath();
      context.moveTo(x - 24, rowTop);
      context.lineTo(x - 24, h - 40);
      context.stroke();
    }
    context.fillStyle = colours.muted;
    context.font = `600 28px ${font}`;
    context.fillText(label, x, rowTop + 50);
    context.fillStyle = alarm ? colours.red : colours.ink;
    context.font = `600 ${index === 0 ? 40 : 48}px ${font}`;
    context.fillText(value, x, rowTop + 108);
  });
}

/** Tiny tag above each machine in the plant overview: its number on its status colour. */
export function drawMiniTag(canvas: HTMLCanvasElement, machine: MachineRuntime, font = plateFont()) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const w = canvas.width;
  const h = canvas.height;
  const alarm = machine.state === "fault" || machine.status === "critical";
  context.clearRect(0, 0, w, h);
  context.fillStyle = alarm ? colours.red : machine.status === "attention" ? colours.amber : colours.plate;
  context.fillRect(0, 0, w, h);
  context.strokeStyle = colours.ink;
  context.lineWidth = 6;
  context.strokeRect(3, 3, w - 6, h - 6);
  context.fillStyle = alarm ? "#ffffff" : colours.ink;
  context.font = `700 ${Math.round(h * 0.6)}px ${font}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(machine.spec.machineId.slice(-2), w / 2, h / 2 + 4);
}
