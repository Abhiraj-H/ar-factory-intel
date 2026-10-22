export const percent = (value: number) => `${Math.round(value * 100)}%`;
export const celsius = (value: number) => `${value.toFixed(1)} °C`;
export const mmPerSecond = (value: number) => `${value.toFixed(1)} mm/s`;
export const count = (value: number) => Math.round(value).toLocaleString("en-IN");

/** Wall-clock time at the plant (IST) for a moment in the shift. */
export function plantClock(shiftStart: number, t: number, seconds = false) {
  return new Date(shiftStart + t * 1000).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
  });
}

export function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return `${Math.max(0, Math.round(seconds))} s`;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
}

export function elapsed(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
