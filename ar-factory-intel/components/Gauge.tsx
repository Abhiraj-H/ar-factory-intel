const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

type GaugeProps = {
  /** Reading on a 0-1 scale, or null before live data arrives. */
  value: number | null;
  /** Safe limit: past it the bar turns red. */
  limit?: number;
  /** Warning threshold, marked in amber. */
  warn?: number;
  /** A neutral target mark, for readings where higher is better. */
  mark?: number;
  label: string;
};

/**
 * A rating-plate bar: the reading as a filled bar on a recessed track with its thresholds
 * marked. Past the limit the fill turns red and the tick thickens, so state is never colour alone.
 */
export function Gauge({ value, limit, warn, mark, label }: GaugeProps) {
  const over = value !== null && limit !== undefined && value >= limit;
  const warning = !over && value !== null && warn !== undefined && value >= warn;
  return (
    <span className="gauge" data-state={over ? "over" : warning ? "warn" : undefined} role="img" aria-label={label}>
      <i style={{ transform: `scaleX(${clamp01(value ?? 0)})` }} />
      {mark !== undefined && <b className="gauge-mark" style={{ left: `${clamp01(mark) * 100}%` }} />}
      {warn !== undefined && <b className="gauge-warn" style={{ left: `${clamp01(warn) * 100}%` }} />}
      {limit !== undefined && <b className="gauge-limit" style={{ left: `${clamp01(limit) * 100}%` }} />}
    </span>
  );
}
