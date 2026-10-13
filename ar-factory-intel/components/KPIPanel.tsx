"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Machine } from "@/lib/types";

type LiveMetrics = Pick<
  Machine,
  | "temperature"
  | "vibration"
  | "production"
  | "oee"
  | "downtimeMinutes"
  | "failureProbability"
  | "status"
>;

const labels = { healthy: "Operating normally", attention: "Review required", critical: "Failure risk high" };

export function KPIPanel({ machine, live }: { machine: Machine; live: LiveMetrics }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const danger = live.status === "critical";

  return (
    <>
      <section className={`ar-panel ${live.status}`} aria-live="polite">
        {danger && (
          <div className="warning-banner">
            <span>!</span>
            <div><strong>Abnormal condition detected</strong><small>Temperature and vibration exceed the safe operating range.</small></div>
          </div>
        )}
        <header className="panel-header">
          <div>
            <p>{machine.line} · LIVE ASSET</p>
            <h1>{machine.name}</h1>
            <span>{machine.machineId}</span>
          </div>
          <div className={`panel-health ${live.status}`}><i />{labels[live.status]}</div>
        </header>

        <div className="primary-reading">
          <div>
            <span>PRODUCTION</span>
            <strong>{live.production.toLocaleString()}</strong>
            <small>of {machine.target.toLocaleString()} units</small>
          </div>
          <div className="panel-oee">
            <span>OEE</span>
            <strong>{Math.round(live.oee * 100)}%</strong>
            <i><b style={{ width: `${live.oee * 100}%` }} /></i>
          </div>
        </div>

        <div className="metric-grid">
          <Metric label="Temperature" value={`${live.temperature.toFixed(1)}°C`} abnormal={live.temperature >= 82} />
          <Metric label="Vibration" value={`${live.vibration.toFixed(1)} mm/s`} abnormal={live.vibration >= 4} />
          <Metric label="Downtime" value={`${live.downtimeMinutes} min`} />
          <Metric label="Defect rate" value={`${(machine.defectRate * 100).toFixed(1)}%`} />
        </div>

        <div className="risk-row">
          <div>
            <span>Predicted failure risk</span>
            <small>Next 24 hours</small>
          </div>
          <strong>{Math.round(live.failureProbability * 100)}%</strong>
          <div className="risk-meter"><i style={{ width: `${live.failureProbability * 100}%` }} /></div>
        </div>

        <button className="history-button" onClick={() => setHistoryOpen(true)}>
          View 14-day history <span aria-hidden="true">↗</span>
        </button>
      </section>

      {historyOpen && (
        <div className="history-backdrop" role="dialog" aria-modal="true" aria-label={`${machine.name} history`}>
          <section className="history-sheet">
            <header>
              <div><p>14-DAY TREND</p><h2>{machine.name}</h2></div>
              <button onClick={() => setHistoryOpen(false)} aria-label="Close historical graph">×</button>
            </header>
            <div className="chart-legend"><i /> Temperature, °C</div>
            <div className="history-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={machine.history} margin={{ top: 10, right: 4, left: -22, bottom: 0 }}>
                  <defs><linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#67c9ff" stopOpacity={0.42}/><stop offset="100%" stopColor="#347dff" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid stroke="#ffffff12" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(date) => date.slice(8)} tick={{ fill: "#889298", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#889298", fontSize: 11 }} axisLine={false} tickLine={false} domain={["dataMin - 5", "dataMax + 5"]} />
                  <Tooltip contentStyle={{ background: "#11171a", border: "1px solid #2d363b", borderRadius: 8, fontSize: 12 }} labelFormatter={(date) => `September ${String(date).slice(8)}`} />
                  <Area type="monotone" dataKey="temperature" stroke="#67c9ff" strokeWidth={2.5} fill="url(#tempFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="history-stats">
              <div><span>Average</span><strong>{(machine.history.reduce((a, b) => a + b.temperature, 0) / machine.history.length).toFixed(1)}°C</strong></div>
              <div><span>Peak</span><strong>{Math.max(...machine.history.map((item) => item.temperature)).toFixed(1)}°C</strong></div>
              <div><span>Maintenance</span><strong>{machine.lastMaintenance.slice(5)}</strong></div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function Metric({ label, value, abnormal = false }: { label: string; value: string; abnormal?: boolean }) {
  return <div className={abnormal ? "metric abnormal" : "metric"}><span>{label}</span><strong>{value}</strong><small>{abnormal ? "Above range" : "Within range"}</small></div>;
}
