import { NextRequest, NextResponse } from "next/server";
import machines from "@/lib/machines.json";
import type { Machine } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const typedMachines = machines as Machine[];

  if (!id) {
    return NextResponse.json(typedMachines, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const machine = typedMachines.find(
    (candidate) => candidate.machineId.toLowerCase() === id.toLowerCase(),
  );

  if (!machine) {
    return NextResponse.json({ error: "Machine not found" }, { status: 404 });
  }

  return NextResponse.json(machine, {
    headers: { "Cache-Control": "no-store" },
  });
}
