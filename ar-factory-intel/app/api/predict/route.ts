import { NextRequest, NextResponse } from "next/server";
import { simulateUntil } from "@/lib/sim/engine";
import { snapshotOf } from "@/lib/sim/snapshot";

export const dynamic = "force-dynamic";

// Failure risk from the live simulated readings: 40% temperature, 30% vibration, 30% (1 - OEE).
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? request.nextUrl.searchParams.get("machineId");
  const machine = snapshotOf(simulateUntil(Date.now())).machines.find(
    (candidate) => candidate.machineId.toLowerCase() === id?.toLowerCase(),
  );

  if (!machine) {
    return NextResponse.json({ error: "Machine not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      machineId: machine.machineId,
      failureProbability: Number(machine.risk.toFixed(2)),
      status: machine.status,
      state: machine.state,
      factors: {
        temperature: Number(machine.temperature.toFixed(1)),
        vibration: Number(machine.vibration.toFixed(2)),
        oee: Number(machine.oee.toFixed(3)),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
