"use client";

import { plantClock } from "@/lib/format";
import { usePlant } from "@/lib/sim/store";

export function EventLog({ limit = 9 }: { limit?: number }) {
  const plant = usePlant();
  const events = plant?.events.slice(0, limit) ?? [];
  return (
    <section className="plate event-log" aria-labelledby="events-title">
      <header className="panel-head">
        <h2 id="events-title">Event log</h2>
        <span className="stamp">{plant?.shiftName ?? ""}</span>
      </header>
      {plant && events.length === 0 ? (
        <p className="panel-empty">Nothing logged yet this shift.</p>
      ) : (
        <ol className="event-list">
          {events.map((event) => (
            <li key={event.id} data-severity={event.severity}>
              <time>{plantClock(plant!.shiftStart, event.t, true)}</time>
              <span>{event.message}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
