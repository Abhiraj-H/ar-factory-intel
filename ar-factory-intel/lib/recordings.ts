// Real sensor recordings that drive some machines instead of the simulator, and the reading
// channels (labels, units and limits) for every machine. Recordings are built from public
// datasets by scripts/data/build_recordings.py.

import { compressorRecording } from "./data/compressor.ts";
import { hydraulicRecording } from "./data/hydraulic.ts";
import { specFor } from "./plant.ts";
import type { RecordingId } from "./plant.ts";
import { TEMPERATURE_LIMIT, TRIP_TEMPERATURE, TRIP_VIBRATION, VIBRATION_LIMIT } from "./risk.ts";

export type Channel = {
  label: string;
  short: string;
  unit: string;
  /** Sensor name in the source dataset, for recorded channels. */
  sensor?: string;
  /** Reading at which the machine raises an alarm. */
  alarm: number;
  /** Reading at which the machine trips, or null if it never trips on this channel. */
  trip: number | null;
  /** Healthy and failing reference points the failure-risk score normalises between. */
  low: number;
  high: number;
  gaugeMin: number;
  gaugeMax: number;
};

export type Channels = { temperature: Channel; vibration: Channel };

export type RecordedHistoryPoint = { date: string; label?: string; temperature: number; vibration: number; oee?: number };

export type Recording = {
  id: RecordingId;
  title: string;
  citation: string;
  url: string;
  license: string;
  /** Seconds of real time per stored sample. */
  stepSeconds: number;
  temperature: number[];
  /** The second channel; vibration for the hydraulic rig, motor current for the compressor. */
  vibration: number[];
  /** Mean 1 Hz shape within one sample, added back when replaying at 1 Hz. */
  profile?: { temperature: number[]; vibration: number[] };
  /** Sample ranges [start, end) of normal running and of the recorded failure. */
  healthy: [number, number] | number[];
  fault: [number, number] | number[];
  /** The recorded failure is replayed this many times faster than real time. */
  faultSpeedup: number;
  faultLabel: string;
  faultDetail: string;
  faultAlarm: string;
  channels: { temperature: Channel; vibration: Channel };
  history: RecordedHistoryPoint[];
};

export const recordings: Record<RecordingId, Recording> = {
  hydraulic: hydraulicRecording,
  compressor: compressorRecording,
};

export const recordingFor = (machineId: string) => {
  const id = specFor(machineId)?.recording;
  return id ? recordings[id] : undefined;
};

/** Channels of the simulated machines: °C and mm/s against the plant-wide limits. */
export const simulatedChannels: Channels = {
  temperature: { label: "Temperature", short: "Temp", unit: "°C", alarm: TEMPERATURE_LIMIT, trip: TRIP_TEMPERATURE, low: 45, high: 95, gaugeMin: 20, gaugeMax: 110 },
  vibration: { label: "Vibration", short: "Vib", unit: "mm/s", alarm: VIBRATION_LIMIT, trip: TRIP_VIBRATION, low: 0.5, high: 6, gaugeMin: 0, gaugeMax: 8 },
};

export const channelsFor = (machineId: string): Channels => recordingFor(machineId)?.channels ?? simulatedChannels;

export const formatReading = (channel: Channel, value: number) =>
  `${value.toFixed(channel.unit === "A" ? 2 : 1)} ${channel.unit}`;

export const gaugeScale = (channel: Channel, value: number) =>
  (value - channel.gaugeMin) / (channel.gaugeMax - channel.gaugeMin);

/** Readings at or above their alarm level, by label. */
export function abnormalChannels(machineId: string, temperature: number, vibration: number) {
  const channels = channelsFor(machineId);
  const out: string[] = [];
  if (temperature >= channels.temperature.alarm) out.push(channels.temperature.label);
  if (vibration >= channels.vibration.alarm) out.push(channels.vibration.label);
  return out;
}

const lerp = (series: number[], position: number) => {
  const i = Math.floor(position);
  const a = series[i];
  const b = series[Math.min(series.length - 1, i + 1)];
  return a + (b - a) * (position - i);
};

/**
 * Readings at a moment of normal running. Each shift starts at a different place in the
 * recording, and the recording loops, so every device replaying the shift sees the same values.
 */
export function healthySample(recording: Recording, shiftIndex: number, t: number) {
  const [start, end] = recording.healthy;
  const length = end - start;
  const offset = ((shiftIndex % 7) + 7) % 7 * Math.floor(length / 7);
  const position = start + (((t / recording.stepSeconds + offset) % length) + length) % length;
  return withProfile(recording, position, t);
}

/** Readings `seconds` after the recorded failure began, replayed faster than real time. */
export function faultSample(recording: Recording, seconds: number) {
  const [start, end] = recording.fault;
  const position = Math.min(end - 1.001, start + (seconds * recording.faultSpeedup) / recording.stepSeconds);
  return withProfile(recording, position, seconds);
}

function withProfile(recording: Recording, position: number, t: number) {
  let temperature = lerp(recording.temperature, position);
  let vibration = lerp(recording.vibration, position);
  if (recording.profile) {
    const second = ((Math.floor(t) % 60) + 60) % 60;
    temperature += recording.profile.temperature[second];
    vibration += recording.profile.vibration[second];
  }
  return { temperature, vibration };
}
