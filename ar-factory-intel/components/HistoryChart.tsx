"use client";

import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { baselineFor } from "@/lib/baseline";
import { specFor } from "@/lib/plant";
import { channelsFor, formatReading } from "@/lib/recordings";
import type { HistoryPoint } from "@/lib/types";

type Metric = {
  key: string;
  label: string;
  value: (point: HistoryPoint) => number;
  format: (value: number) => string;
  limit?: number;
  /** For OEE and output, the notable extreme is the worst (lowest) day. */
  lowIsBad?: boolean;
};

function metricsFor(machineId: string): Metric[] {
  const { temperature, vibration } = channelsFor(machineId);
  const readings: Metric[] = [
    { key: "temperature", label: temperature.short, value: (p) => p.temperature, format: (v) => formatReading(temperature, v), limit: temperature.alarm },
    { key: "vibration", label: vibration.short === "Vib" ? "Vibration" : vibration.short, value: (p) => p.vibration, format: (v) => formatReading(vibration, v), limit: vibration.alarm },
  ];
  if (specFor(machineId)?.line === null) return readings;
  return [
    ...readings,
    { key: "oee", label: "OEE", value: (p) => Math.round(p.oee * 100), format: (v) => `${Math.round(v)}%`, lowIsBad: true },
    { key: "production", label: "Output", value: (p) => p.production, format: (v) => Math.round(v).toLocaleString("en-IN"), lowIsBad: true },
  ];
}

const day = (date: string, month: "short" | "long" = "short") =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month, timeZone: "UTC" });

const ink = "#1b1d1c";
const muted = "#565b57";

export function HistoryChart({ machineId }: { machineId: string }) {
  const metrics = metricsFor(machineId);
  const [metricKey, setMetricKey] = useState(metrics[0].key);
  const machine = baselineFor(machineId);
  if (!machine) return null;
  const metric = metrics.find((item) => item.key === metricKey) ?? metrics[0];
  // Recorded blocks carry their own label (hours into the experiment); days show the date.
  const data = machine.history.map((point) => ({ date: point.label ?? point.date, value: metric.value(point) }));
  const labelled = machine.history.some((point) => point.label);
  const values = data.map((point) => point.value);
  const average = values.reduce((a, b) => a + b, 0) / values.length;
  const extreme = metric.lowIsBad ? Math.min(...values) : Math.max(...values);
  const low = Math.min(...values, metric.limit ?? Infinity);
  const high = Math.max(...values, metric.limit ?? -Infinity);
  const pad = Math.max((high - low) * 0.15, 1);

  return (
    <div>
      <div className="history-tabs" role="tablist" aria-label="Reading">
        {metrics.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={item.key === metric.key} onClick={() => setMetricKey(item.key)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="history-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#b6bab4" vertical={false} />
            <XAxis dataKey="date" tickFormatter={(date) => (labelled ? String(date) : String(date).slice(8))} tick={{ fill: muted, fontSize: 12 }} axisLine={{ stroke: "#8b908a" }} tickLine={false} />
            <YAxis width={44} tick={{ fill: muted, fontSize: 12 }} axisLine={false} tickLine={false} domain={[Math.floor(Math.max(0, low - pad)), Math.ceil(high + pad)]} allowDataOverflow />
            <Tooltip
              contentStyle={{ background: "#eff1ec", border: "1px solid #8b908a", borderRadius: 2, fontSize: 13, color: ink }}
              labelFormatter={(date) => (labelled ? `${date} into the run` : day(String(date), "long"))}
              formatter={(value) => [metric.format(Number(value)), metric.label]}
            />
            {metric.limit !== undefined && <ReferenceLine y={metric.limit} stroke="#c4301c" strokeWidth={1.5} strokeDasharray="5 4" label={{ value: "Limit", position: "insideTopRight", fill: "#a3271a", fontSize: 12 }} />}
            <Area type="monotone" dataKey="value" stroke={ink} strokeWidth={2} fill={ink} fillOpacity={0.08} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <dl className="history-stats">
        <div><dt>{labelled ? "Average" : "14-day average"}</dt><dd>{metric.format(average)}</dd></div>
        <div><dt>{metric.lowIsBad ? "Worst day" : "Peak"}</dt><dd>{metric.format(extreme)}</dd></div>
        <div><dt>Last service</dt><dd>{day(machine.lastMaintenance)}</dd></div>
      </dl>
    </div>
  );
}
