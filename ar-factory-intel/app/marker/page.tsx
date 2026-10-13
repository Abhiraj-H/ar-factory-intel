import Link from "next/link";
import machineData from "@/lib/machines.json";
import type { Machine } from "@/lib/types";

const machines = machineData as Machine[];

export default function MarkerGalleryPage() {
  return (
    <main className="marker-page marker-gallery-page">
      <div className="marker-actions">
        <Link href="/" className="text-link">Back to fleet</Link>
        <span className="print-button">Print from browser menu</span>
      </div>
      <header className="marker-gallery-header">
        <p className="eyebrow">Unique AR tracking targets</p>
        <h1>Machine marker library</h1>
        <p>Each demo machine has its own tracking pattern. Open one marker on a second screen or print it, then launch that machine&apos;s scanner.</p>
      </header>
      <section className="marker-grid">
        {machines.map((machine) => (
          <article className="marker-card" key={machine.machineId}>
            <img src={`/markers/${machine.machineId}.svg`} alt={`${machine.machineId} AR marker`} />
            <div>
              <span>{machine.line}</span>
              <h2>{machine.name}</h2>
              <strong>{machine.machineId}</strong>
            </div>
            <div className="marker-card-actions">
              <Link href={`/marker/${machine.machineId}`}>Open marker</Link>
              <Link href={`/ar/${machine.machineId}`}>Scan in AR</Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
