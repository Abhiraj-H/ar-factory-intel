import { NextRequest, NextResponse } from "next/server";
import { baselineFor, baselineMachines } from "@/lib/baseline";
import { simulateUntil } from "@/lib/sim/engine";
import { snapshotOf } from "@/lib/sim/snapshot";

export const dynamic = "force-dynamic";

// Each machine's identity and 14-day history, with its live reading from the plant simulation.
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const live = snapshotOf(simulateUntil(Date.now())).machines;
  const withLive = (machineId: string) => ({
    ...baselineFor(machineId)!,
    live: live.find((machine) => machine.machineId === machineId),
  });

  if (!id) {
    return NextResponse.json(baselineMachines.map((machine) => withLive(machine.machineId)), { headers: { "Cache-Control": "no-store" } });
  }
  if (!baselineFor(id)) {
    return NextResponse.json({ error: "Machine not found" }, { status: 404 });
  }
  return NextResponse.json(withLive(id.toUpperCase()), { headers: { "Cache-Control": "no-store" } });
}
