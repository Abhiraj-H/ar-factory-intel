"use client";

import { ArrowRight } from "lucide-react";
import { MachinePlate } from "./MachinePlate";
import { count } from "@/lib/format";
import { lineFlow, lineNames, specFor, utilityIds } from "@/lib/plant";
import type { LineId } from "@/lib/plant";
import { BUFFER_CAPACITY } from "@/lib/sim/engine";
import { usePlant } from "@/lib/sim/store";

export function LineSection({ line }: { line: LineId }) {
  const plant = usePlant();
  const snapshot = plant?.lines.find((item) => item.id === line);
  const flow = lineFlow[line];
  return (
    <section className="line" aria-labelledby={`line-${line}`}>
      <header className="line-head">
        <h2 id={`line-${line}`}>
          <span className="line-letter" aria-hidden="true">{line}</span>
          <span>
            Line {line} <span className="line-name">{lineNames[line]}</span>
          </span>
        </h2>
        <p className="stamp">{flow.map((id) => specFor(id)?.name).join(" → ")}</p>
      </header>
      <ol className="line-flow" data-stations={flow.length}>
        {flow.map((machineId, index) => (
          <li key={machineId} className="line-station">
            <MachinePlate machineId={machineId} />
            {index < flow.length - 1 && <Buffer level={snapshot?.buffers[index] ?? null} />}
          </li>
        ))}
        <li className="line-output">
          <span className="stamp">Shipped</span>
          <strong>{snapshot ? count(snapshot.shipped) : "—"}</strong>
          <small>this shift</small>
        </li>
      </ol>
    </section>
  );
}

/** Work in progress queued between two stations. */
function Buffer({ level }: { level: number | null }) {
  return (
    <div className="buffer" aria-label={level === null ? "Buffer" : `${level} of ${BUFFER_CAPACITY} parts waiting`}>
      <ArrowRight size={16} aria-hidden="true" />
      <span className="buffer-count">{level ?? "–"}</span>
      <span className="buffer-label">WIP</span>
      <span className="buffer-slots" aria-hidden="true">
        {Array.from({ length: BUFFER_CAPACITY }, (_, slot) => (
          <i key={slot} data-filled={level !== null && slot < level ? true : undefined} />
        ))}
      </span>
    </div>
  );
}

/** Machines that serve the whole plant rather than one line, such as the air compressor. */
export function UtilitySection() {
  if (!utilityIds.length) return null;
  return (
    <section className="line" aria-labelledby="line-utilities">
      <header className="line-head">
        <h2 id="line-utilities">
          <span className="line-letter" aria-hidden="true">U</span>
          <span>
            Utilities <span className="line-name">Serve every line</span>
          </span>
        </h2>
        <p className="stamp">{utilityIds.map((id) => specFor(id)?.name).join(" · ")}</p>
      </header>
      <ol className="line-flow utility-flow">
        {utilityIds.map((machineId) => (
          <li key={machineId} className="line-station">
            <MachinePlate machineId={machineId} />
          </li>
        ))}
      </ol>
    </section>
  );
}
