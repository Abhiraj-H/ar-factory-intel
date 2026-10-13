import Link from "next/link";
import { notFound } from "next/navigation";
import machineData from "@/lib/machines.json";
import type { Machine } from "@/lib/types";

const machines = machineData as Machine[];

export default function MachineMarkerPage({ params }: { params: { machineId: string } }) {
  const machineId = decodeURIComponent(params.machineId).toUpperCase();
  const machine = machines.find((item) => item.machineId === machineId);
  if (!machine) notFound();

  return (
    <main className="marker-page">
      <div className="marker-actions">
        <Link href="/marker" className="text-link">All markers</Link>
        <Link href={`/ar/${machine.machineId}`} className="print-button">Launch scanner</Link>
      </div>
      <section className="marker-sheet">
        <p className="eyebrow">Unique machine target</p>
        <h1>{machine.name}</h1>
        <p>Display this complete square on another screen or print it. Keep the full black border visible while scanning.</p>
        <img className="hiro-marker" src={`/markers/${machine.machineId}.svg`} alt={`${machine.machineId} augmented reality marker`} />
        <div className="marker-label">FORGESIGHT / {machine.machineId} / {machine.line}</div>
      </section>
    </main>
  );
}
