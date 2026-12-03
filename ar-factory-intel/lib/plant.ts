export const PLANT_NAME = "Plant 04";
export const PLANT_SITE = "Pune";

export type MachineKind =
  | "mill"
  | "press"
  | "laser"
  | "robot"
  | "packer"
  | "molder"
  | "lathe"
  | "welder"
  | "brake"
  | "compressor";

/** Recorded sensor data that drives a machine instead of the simulator (see lib/recordings.ts). */
export type RecordingId = "hydraulic" | "compressor";

export type MachineSpec = {
  machineId: string;
  name: string;
  /** Production line, or null for a plant utility that makes no parts. */
  line: LineId | null;
  kind: MachineKind;
  /** When set, temperature and the second reading are replayed from a real recording. */
  recording?: RecordingId;
  /** Ideal seconds per part at 100% speed. */
  cycleTime: number;
  /** Operating temperature (°C) and vibration (mm/s) of a freshly serviced machine. */
  nominalTemperature: number;
  nominalVibration: number;
  /** Wear added per running second at 100% speed; wear 1 is due for overhaul. */
  wearRate: number;
  /** Wear at the start of the shift, so machines are out of phase with each other. */
  initialWear: number;
  /** Plate data printed on the asset tag. */
  model: string;
  serial: string;
  year: number;
  ratedPower: string;
};

export type LineId = "A" | "B" | "C";

export const lineNames: Record<LineId, string> = {
  A: "Sheet metal",
  B: "Moulding & assembly",
  C: "Turning & welding",
};

export const machineSpecs: MachineSpec[] = [
  { machineId: "MACHINE-01", name: "CNC Mill", line: "A", kind: "mill", cycleTime: 6.2, nominalTemperature: 52, nominalVibration: 1.1, wearRate: 0.00007, initialWear: 0.22, model: "VMC-850", serial: "FS-2209-0117", year: 2021, ratedPower: "18.5 kW" },
  { machineId: "MACHINE-02", name: "Hydraulic Press", line: "A", kind: "press", cycleTime: 6.0, nominalTemperature: 55, nominalVibration: 1.6, wearRate: 0.00006, initialWear: 0.41, model: "HP-250T", serial: "FS-1907-0042", year: 2019, ratedPower: "37 kW" },
  { machineId: "MACHINE-03", name: "Laser Cutter", line: "A", kind: "laser", cycleTime: 6.0, nominalTemperature: 62, nominalVibration: 1.8, wearRate: 0.00011, initialWear: 0.58, model: "FL-3015 6kW", serial: "FS-2011-0263", year: 2020, ratedPower: "6 kW" },
  { machineId: "MACHINE-04", name: "Assembly Robot", line: "B", kind: "robot", cycleTime: 7.0, nominalTemperature: 45, nominalVibration: 1.2, wearRate: 0.00005, initialWear: 0.12, model: "AR-6 Six-axis", serial: "FS-2302-0388", year: 2023, ratedPower: "4.2 kW" },
  { machineId: "MACHINE-05", name: "Packaging Cell", line: "B", kind: "packer", cycleTime: 6.8, nominalTemperature: 42, nominalVibration: 1.0, wearRate: 0.00008, initialWear: 0.47, model: "PC-40 Case packer", serial: "FS-2104-0151", year: 2021, ratedPower: "7.5 kW" },
  { machineId: "MACHINE-06", name: "Injection Molder", line: "B", kind: "molder", cycleTime: 7.5, nominalTemperature: 64, nominalVibration: 2.1, wearRate: 0.00009, initialWear: 0.66, model: "IM-180 Toggle", serial: "FS-1811-0029", year: 2018, ratedPower: "30 kW" },
  { machineId: "MACHINE-07", name: "Lathe Station", line: "C", kind: "lathe", cycleTime: 8.0, nominalTemperature: 54, nominalVibration: 1.5, wearRate: 0.00006, initialWear: 0.31, model: "CL-400 CNC", serial: "FS-2006-0204", year: 2020, ratedPower: "15 kW" },
  { machineId: "MACHINE-08", name: "Welding Robot", line: "C", kind: "welder", cycleTime: 7.6, nominalTemperature: 60, nominalVibration: 1.4, wearRate: 0.00010, initialWear: 0.52, model: "WR-6 MIG cell", serial: "FS-2203-0310", year: 2022, ratedPower: "11 kW" },
  // Plate data from the TRUMPF TruBend Series 5000 datasheet; readings replayed from the UCI hydraulic test rig.
  { machineId: "MACHINE-09", name: "Press Brake", line: "A", kind: "brake", recording: "hydraulic", cycleTime: 6.0, nominalTemperature: 36, nominalVibration: 0.55, wearRate: 0.00006, initialWear: 0.2, model: "TruBend 5130", serial: "FS-2108-0412", year: 2021, ratedPower: "1300 kN" },
  // Readings replayed from the MetroPT-3 air production unit (Porto metro, 2020).
  { machineId: "MACHINE-10", name: "Air Compressor", line: null, kind: "compressor", recording: "compressor", cycleTime: 60, nominalTemperature: 60, nominalVibration: 4, wearRate: 0.00004, initialWear: 0.2, model: "Screw APU", serial: "FS-1903-0077", year: 2019, ratedPower: "Plant air" },
];

/** Order parts flow through each line, upstream first. */
export const lineFlow: Record<LineId, string[]> = {
  A: ["MACHINE-03", "MACHINE-09", "MACHINE-02", "MACHINE-01"],
  B: ["MACHINE-06", "MACHINE-04", "MACHINE-05"],
  C: ["MACHINE-07", "MACHINE-08"],
};

export const lineIds = Object.keys(lineFlow) as LineId[];

/** Plant utilities: they run alongside the lines but make no parts. */
export const utilityIds = machineSpecs.filter((spec) => spec.line === null).map((spec) => spec.machineId);

/** Where a machine sits: its line, or the plant utilities. */
export const locationOf = (spec: MachineSpec) => (spec.line ? `Line ${spec.line} · ${lineNames[spec.line]}` : "Utilities · Plant air");

export const productionMachineCount = machineSpecs.filter((spec) => spec.line !== null).length;

export const specFor = (machineId: string) =>
  machineSpecs.find((spec) => spec.machineId === machineId.toUpperCase());
