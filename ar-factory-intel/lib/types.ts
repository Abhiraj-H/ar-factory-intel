export type MachineStatus = "healthy" | "attention" | "critical";

export type HistoryPoint = {
  date: string;
  /** Shown instead of the date for recorded history that is not daily. */
  label?: string;
  temperature: number;
  vibration: number;
  oee: number;
  production: number;
};

export type Machine = {
  machineId: string;
  name: string;
  line: string;
  production: number;
  target: number;
  efficiency: number;
  oee: number;
  downtimeMinutes: number;
  defectRate: number;
  temperature: number;
  vibration: number;
  failureProbability: number;
  status: MachineStatus;
  lastMaintenance: string;
  history: HistoryPoint[];
};

export type LiveMetrics = Pick<
  Machine,
  | "temperature"
  | "vibration"
  | "production"
  | "oee"
  | "downtimeMinutes"
  | "failureProbability"
  | "status"
>;
