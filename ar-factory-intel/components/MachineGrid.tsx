"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Machine } from "@/lib/types";

type StatusFilter = "all" | Machine["status"];

const statusLabel = {
  healthy: "Operational",
  attention: "Attention",
  critical: "At risk",
};

export function MachineGrid() {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    fetch("/api/machines")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load machines");
        return response.json();
      })
      .then(setMachines)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const summary = useMemo(() => {
    if (!machines.length) return { averageOee: 0, output: 0, alerts: 0 };
    return {
      averageOee: Math.round(
        (machines.reduce((total, machine) => total + machine.oee, 0) /
          machines.length) *
          100,
      ),
      output: machines.reduce((total, machine) => total + machine.production, 0),
      alerts: machines.filter((machine) => machine.status !== "healthy").length,
    };
  }, [machines]);

  const filteredMachines = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return machines.filter((machine) => {
      const matchesStatus = statusFilter === "all" || machine.status === statusFilter;
      const matchesQuery =
        !needle ||
        machine.machineId.toLowerCase().includes(needle) ||
        machine.name.toLowerCase().includes(needle) ||
        machine.line.toLowerCase().includes(needle);
      return matchesStatus && matchesQuery;
    });
  }, [machines, query, statusFilter]);

  return (
    <main className="fleet-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="ForgeSight home">
          <span className="brand-mark" aria-hidden="true">
            F
          </span>
          <span>
            <strong>ForgeSight</strong>
            <small>AR Factory Intelligence</small>
          </span>
        </Link>
        <div className="live-status">
          <span className="pulse-dot" />
          Live telemetry
        </div>
      </header>

      <section className="overview-header">
        <div>
          <p className="eyebrow">Plant 04 / Pune</p>
          <h1>Production floor</h1>
          <p className="overview-copy">Select a machine, then scan the floor marker to inspect it in AR.</p>
        </div>
        <div className="header-actions">
          <Link href="/marker" className="secondary-button">
            Open AR markers
          </Link>
          <Link href="/ar/MACHINE-01" className="primary-button">
            Launch scanner
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      <section className="summary-strip" aria-label="Factory summary">
        <div>
          <span>Fleet OEE</span>
          <strong>{summary.averageOee}%</strong>
          <small>Across 8 assets</small>
        </div>
        <div>
          <span>Units today</span>
          <strong>{summary.output.toLocaleString()}</strong>
          <small>Target 11,200</small>
        </div>
        <div>
          <span>Active alerts</span>
          <strong className={summary.alerts > 0 ? "alert-number" : ""}>{summary.alerts}</strong>
          <small>Requires review</small>
        </div>
        <div className="summary-progress-wrap">
          <span>Shift progress</span>
          <strong>06:42</strong>
          <div className="summary-progress"><i style={{ width: "72%" }} /></div>
        </div>
      </section>

      <section className="machine-section">
        <div className="section-heading">
          <h2>Connected machines</h2>
          <span>{filteredMachines.length || (loading ? 8 : 0)} shown</span>
        </div>

        <div className="fleet-controls" aria-label="Machine filters">
          <label className="machine-search">
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search machine, ID or line"
              aria-label="Search machines"
            />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search">×</button>}
          </label>
          <div className="status-filters">
            {(["all", "healthy", "attention", "critical"] as StatusFilter[]).map((filter) => (
              <button
                key={filter}
                className={statusFilter === filter ? "active" : ""}
                onClick={() => setStatusFilter(filter)}
                aria-pressed={statusFilter === filter}
              >
                {filter === "all" ? "All assets" : filter === "healthy" ? "Operational" : filter === "critical" ? "At risk" : "Attention"}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="machine-grid" aria-label="Loading machines">
            {Array.from({ length: 8 }, (_, index) => (
              <div className="machine-card skeleton" key={index} />
            ))}
          </div>
        )}

        {error && (
          <div className="error-state">
            <strong>Telemetry is unavailable.</strong>
            <span>Refresh the page to reconnect.</span>
          </div>
        )}

        {!loading && !error && (
          <div className="machine-grid">
            {filteredMachines.map((machine) => {
              const index = machines.findIndex((item) => item.machineId === machine.machineId);
              return (
              <article className={`machine-card status-${machine.status}`} key={machine.machineId}>
                <div className="card-topline">
                  <span className="machine-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className={`status-badge ${machine.status}`}>
                    <i /> {statusLabel[machine.status]}
                  </span>
                </div>
                <div className="machine-title">
                  <p>{machine.machineId}</p>
                  <h3>{machine.name}</h3>
                  <span>{machine.line}</span>
                </div>
                <div className="oee-row">
                  <div className="oee-dial" style={{ "--oee": `${machine.oee * 360}deg` } as React.CSSProperties}>
                    <div>
                      <strong>{Math.round(machine.oee * 100)}</strong>
                      <span>OEE</span>
                    </div>
                  </div>
                  <div className="compact-metrics">
                    <div><span>Output</span><strong>{machine.production.toLocaleString()}</strong></div>
                    <div><span>Temp</span><strong>{machine.temperature}°C</strong></div>
                    <div><span>Vibration</span><strong>{machine.vibration} mm/s</strong></div>
                  </div>
                </div>
                <div className="card-actions">
                  <Link href={`/marker/${machine.machineId}`}>Marker</Link>
                  <Link className="scan-link" href={`/ar/${machine.machineId}`}>
                    Inspect in AR <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
              );
            })}
          </div>
        )}

        {!loading && !error && filteredMachines.length === 0 && (
          <div className="no-results">
            <strong>No machines match these filters.</strong>
            <button onClick={() => { setQuery(""); setStatusFilter("all"); }}>Reset filters</button>
          </div>
        )}
      </section>
    </main>
  );
}
