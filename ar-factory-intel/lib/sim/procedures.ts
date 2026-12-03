import type { MachineKind } from "../plant.ts";
import type { Condition, FaultKind } from "./engine.ts";

/** Named places on every 3D twin that a repair step can point at. */
export type TwinAnchor = "panel" | "coolant" | "drive" | "work";

export type RepairStep = { anchor: TwinAnchor; title: string; detail: string };

type Nouns = { work: string; drive: string; coolant: string };

const nouns: Record<MachineKind, Nouns> = {
  mill: { work: "spindle and vice", drive: "spindle bearing", coolant: "coolant nozzle and pump" },
  press: { work: "die set", drive: "main ram cylinder", coolant: "hydraulic oil cooler" },
  laser: { work: "cutting head", drive: "gantry drive", coolant: "laser chiller" },
  robot: { work: "gripper", drive: "joint 2 gearbox", coolant: "controller cabinet fan" },
  packer: { work: "tape sealer head", drive: "belt drive motor", coolant: "sealer heater" },
  molder: { work: "mould", drive: "toggle clamp", coolant: "mould cooling manifold" },
  lathe: { work: "chuck and turret", drive: "spindle bearing", coolant: "coolant nozzle" },
  welder: { work: "welding torch", drive: "joint 3 gearbox", coolant: "torch water cooler" },
  brake: { work: "punch and V-die", drive: "ram cylinders", coolant: "hydraulic oil cooler" },
  compressor: { work: "air receiver and drain", drive: "motor and air end", coolant: "oil cooler and fan" },
};

export type RepairReason = FaultKind | "service";

export function repairReason(fault: FaultKind | null, condition: Condition | null): RepairReason {
  if (fault) return fault;
  if (condition === "coolant") return "overheat";
  if (condition === "bearing") return "bearing";
  return "service";
}

export const repairTitle: Record<RepairReason, string> = {
  overheat: "Over-temperature recovery",
  bearing: "Vibration fault recovery",
  jam: "Clear a jammed part",
  service: "Preventive service",
};

export function repairSteps(kind: MachineKind, reason: RepairReason): RepairStep[] {
  const n = nouns[kind];
  const isolate: RepairStep = {
    anchor: "panel",
    title: "Stop and lock out",
    detail: "Press cycle stop, switch the main isolator off and hang your lockout tag on the control panel.",
  };
  const restart: RepairStep = {
    anchor: "panel",
    title: "Remove lockout and restart",
    detail: "Remove your tag, reset alarms on the panel and run one part at reduced speed while you watch the readings.",
  };

  if (reason === "overheat") {
    return [
      isolate,
      { anchor: "coolant", title: `Check the ${n.coolant}`, detail: "Look for a blocked filter, a kinked hose or a low level. Clear it and confirm flow returns." },
      { anchor: "work", title: `Let the ${n.work} cool`, detail: "Wait until the temperature reading is below 60 °C before touching anything near the work zone." },
      restart,
    ];
  }
  if (reason === "bearing") {
    return [
      isolate,
      { anchor: "drive", title: `Inspect the ${n.drive}`, detail: "Rotate it by hand. Roughness, noise or play means the bearing is worn; replace it from the spares kit." },
      { anchor: "drive", title: "Lubricate and check alignment", detail: "Grease to the service schedule and check mounting bolts are torqued; loose mounts cause vibration too." },
      restart,
    ];
  }
  if (reason === "jam") {
    return [
      isolate,
      { anchor: "work", title: `Clear the ${n.work}`, detail: "Open the guard and remove the jammed part with the hook tool. Never reach in with the machine energised." },
      { anchor: "work", title: "Inspect for damage", detail: "Check the tooling and fixtures for chips or bends before you close the guard." },
      restart,
    ];
  }
  return [
    isolate,
    { anchor: "drive", title: `Service the ${n.drive}`, detail: "Lubricate, check for play and log the reading on the maintenance card." },
    { anchor: "coolant", title: `Clean the ${n.coolant}`, detail: "Clean filters and check fluid levels so the machine runs cooler." },
    restart,
  ];
}
