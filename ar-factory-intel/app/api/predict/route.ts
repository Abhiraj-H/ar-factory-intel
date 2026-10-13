import { NextRequest, NextResponse } from "next/server";
import machines from "@/lib/machines.json";
import {
  calculateFailureProbability,
  statusFromProbability,
} from "@/lib/generateData";
import type { Machine } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? request.nextUrl.searchParams.get("machineId");
  const machine = (machines as Machine[]).find(
    (candidate) => candidate.machineId.toLowerCase() === id?.toLowerCase(),
  );

  if (!machine) {
    return NextResponse.json({ error: "Machine not found" }, { status: 404 });
  }

  const failureProbability = calculateFailureProbability(
    machine.temperature,
    machine.vibration,
    machine.oee,
  );

  return NextResponse.json({
    machineId: machine.machineId,
    failureProbability,
    status: statusFromProbability(failureProbability),
    factors: {
      temperature: machine.temperature,
      vibration: machine.vibration,
      oee: machine.oee,
    },
  });
}
