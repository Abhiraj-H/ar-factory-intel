const root = process.argv[2];
const E = await import(root + "/lib/sim/engine.ts");
const { snapshotOf } = await import(root + "/lib/sim/snapshot.ts");
const { machineSpecs } = await import(root + "/lib/plant.ts");
const { channelsFor, recordingFor } = await import(root + "/lib/recordings.ts");
const { markerGrid, markerTargets } = await import(root + "/lib/markers.ts");
const SHIFTS = 30;
const out: any = {};
// 1. Replay cost
const times: number[] = [];
for (let k = 0; k < SHIFTS; k++) {
  const t0 = performance.now();
  const p = E.createPlant(1000 + k);
  for (let i = 0; i < E.SHIFT_SECONDS; i++) E.stepPlant(p);
  times.push(performance.now() - t0);
}
times.sort((a, b) => a - b);
const mean = times.reduce((a, b) => a + b) / times.length;
const sd = Math.sqrt(times.reduce((a, b) => a + (b - mean) ** 2, 0) / (times.length - 1));
out.replay = { mean, sd, p95: times[Math.floor(0.95 * (times.length - 1))], max: times.at(-1), perSecondUs: (mean * 1000) / E.SHIFT_SECONDS, machines: machineSpecs.length };
// 2. Per-machine OEE over 30 shifts; time in each state
const acc: Record<string, any> = {};
const states: Record<string, number> = {};
const plantOee: number[] = [];
const shipped: number[] = [];
let trips = 0, alarms = 0;
for (let k = 0; k < SHIFTS; k++) {
  const p = E.createPlant(2000 + k);
  for (let i = 0; i < E.SHIFT_SECONDS; i++) {
    E.stepPlant(p);
    for (const m of p.machines) states[m.state] = (states[m.state] ?? 0) + 1;
  }
  trips += p.events.length; // capped, ignore
  const s = snapshotOf(p);
  for (const m of s.machines) {
    const a = (acc[m.machineId] ??= { name: m.name, line: m.line, A: 0, P: 0, Q: 0, OEE: 0, n: 0 });
    a.A += m.availability; a.P += m.performance; a.Q += m.quality; a.OEE += m.oee; a.n++;
  }
  plantOee.push(s.totals.oee);
  shipped.push(Object.values(p.shipped).reduce((x: number, y: any) => x + y, 0));
}
out.oee = Object.entries(acc).map(([id, a]: any) => ({ id, name: a.name, line: a.line, A: a.A / a.n, P: a.P / a.n, Q: a.Q / a.n, OEE: a.OEE / a.n }));
const pm = plantOee.reduce((a, b) => a + b) / SHIFTS;
out.plantOee = { mean: pm, sd: Math.sqrt(plantOee.reduce((a, b) => a + (b - pm) ** 2, 0) / (SHIFTS - 1)) };
out.shipped = shipped.reduce((a, b) => a + b) / SHIFTS;
const total = Object.values(states).reduce((a, b) => a + b);
out.states = Object.fromEntries(Object.entries(states).map(([k, v]) => [k, v / total]));
// 3. Fault -> alarm -> trip timings
const timing: any[] = [];
for (const spec of machineSpecs) {
  const ch = channelsFor(spec.machineId);
  const conds = recordingFor(spec.machineId) ? ["coolant"] : ["coolant", "bearing"];
  for (const cond of conds) {
    const tripT: number[] = [], alarmLead: number[] = [], alarmT: number[] = [], peaks: number[] = [];
    let tripped = 0;
    for (let k = 0; k < 20; k++) {
      const p = E.createPlant(3000 + k);
      for (let i = 0; i < 300; i++) E.stepPlant(p);
      const m = E.machineById(p, spec.machineId);
      if (m.state !== "running") { for (let i = 0; i < 400 && m.state !== "running"; i++) E.stepPlant(p); }
      E.startCondition(p, spec.machineId, cond);
      const start = p.t;
      let alarmAt: number | null = null, tripAt: number | null = null, peak = 0;
      const field = cond === "bearing" ? "vibration" : "temperature";
      for (let i = 0; i < 1800; i++) {
        E.stepPlant(p);
        peak = Math.max(peak, m[field]);
        if (alarmAt === null && m[field] >= ch[field].alarm) alarmAt = p.t;
        if (m.state === "fault") { tripAt = p.t; break; }
      }
      peaks.push(peak);
      if (alarmAt !== null) alarmT.push(alarmAt - start);
      if (tripAt !== null) { tripped++; tripT.push(tripAt - start); if (alarmAt !== null) alarmLead.push(tripAt - alarmAt); }
    }
    const m = (x: number[]) => x.length ? x.reduce((a, b) => a + b) / x.length : null;
    const s = (x: number[]) => { const mu = m(x)!; return x.length > 1 ? Math.sqrt(x.reduce((a, b) => a + (b - mu) ** 2, 0) / (x.length - 1)) : 0; };
    timing.push({ id: spec.machineId, name: spec.name, cond, T0: spec.nominalTemperature, tripped, trip: m(tripT), tripSd: tripT.length ? s(tripT) : null, alarm: m(alarmT), lead: m(alarmLead), peak: m(peaks) });
  }
}
out.timing = timing;
// 4. Marker misreads
const parity65Decoder = [0,-1,-1,3,-1,5,6,-1,-1,9,10,-1,12,-1,-1,15,-1,17,18,-1,20,-1,-1,23,24,-1,-1,27,-1,29,30,-1,-1,1,2,-1,4,-1,-1,7,8,-1,-1,11,-1,13,14,-1,16,-1,-1,19,-1,21,22,-1,-1,25,26,-1,28,-1,-1,31];
function decode(grid: boolean[][]) {
  const size = 3; const data = grid.flat().map(Number);
  const corners = [0, (size - 1) * size, size * size - 1, size - 1];
  const dirCode = corners.map((c) => data[c]);
  const dir = [0, 1, 2, 3].find((i) => dirCode[i] === 1 && dirCode[(i + 1) % 4] === 1 && dirCode[(i + 2) % 4] === 0);
  if (dir === undefined) return -1;
  let raw = 0; const read = (i: number, j: number) => { raw = (raw << 1) | data[j * size + i]; }; const last = 2;
  if (dir === 0) { for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === last)) continue; read(i, j); } }
  else if (dir === 1) { for (let i = 0; i < size; i++) for (let j = last; j >= 0; j--) { if ((i === 0 && j === last) || (i === last && j === last) || (i === last && j === 0)) continue; read(i, j); } }
  else if (dir === 2) { for (let j = last; j >= 0; j--) for (let i = last; i >= 0; i--) { if ((i === last && j === last) || (i === last && j === 0) || (i === 0 && j === 0)) continue; read(i, j); } }
  else { for (let i = last; i >= 0; i--) for (let j = 0; j < size; j++) { if ((i === last && j === 0) || (i === 0 && j === 0) || (i === 0 && j === last)) continue; read(i, j); } }
  return parity65Decoder[raw];
}
const codes = new Set(markerTargets.map((t: any) => t.code));
const combos = (n: number, k: number): number[][] => k === 0 ? [[]] : n < k ? [] : [...combos(n - 1, k - 1).map((c) => [...c, n - 1]), ...combos(n - 1, k)];
out.markers = [];
for (const k of [1, 2, 3]) {
  let total = 0, rejected = 0, unassigned = 0, wrong = 0, same = 0;
  for (const t of markerTargets) {
    for (const flip of combos(9, k)) {
      const g = markerGrid(t.code).map((r: boolean[]) => [...r]);
      for (const c of flip) g[Math.floor(c / 3)][c % 3] = !g[Math.floor(c / 3)][c % 3];
      const d = decode(g); total++;
      if (d === -1) rejected++; else if (d === t.code) same++; else if (codes.has(d)) wrong++; else unassigned++;
    }
  }
  out.markers.push({ k, total, rejected, unassigned, wrong, same });
}
console.log(JSON.stringify(out, null, 1));
