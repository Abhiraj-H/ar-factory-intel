import { NextResponse } from "next/server";
import { simulateUntil } from "@/lib/sim/engine";
import { snapshotOf } from "@/lib/sim/snapshot";

export const dynamic = "force-dynamic";

/** The whole plant right now: every machine, line buffer and the shift's event log. */
export async function GET() {
  return NextResponse.json(snapshotOf(simulateUntil(Date.now())), { headers: { "Cache-Control": "no-store" } });
}
