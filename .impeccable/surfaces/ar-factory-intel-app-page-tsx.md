---
version: 1
slug: "ar-factory-intel-app-page-tsx"
primary_target: "ar-factory-intel/app/page.tsx"
related_targets: ["ar-factory-intel/app/scan","ar-factory-intel/app/machine","ar-factory-intel/app/marker"]
---

# Surface brief: ForgeSight app (fleet board, phone scanner, machine twin page, marker sheet)

Scope: whole app, one visual world. Mode: operate. The examiners' demo moments (marker lock, twin, guided repair) are the memorable part.

Audience/task: examiners watch a presenter scan printed asset tags with a phone while a laptop shows the plant board. The task is to read plant health at a glance, scan a machine, see its live twin, trigger a fault, and repair it.

## Direction contract

THESIS: Every machine is introduced by its own engraved nameplate, and the printed marker is that plate: scan it and the machine comes alive. Refuses the dark neon SCADA dashboard with glass and glow, and the white SaaS KPI-tile template.

OWN-WORLD: Anodised-aluminium light-grey grounds. Etched near-black Barlow type. Ruled label/value field grids with hairline rules. IDs stamped in semi-condensed caps with tabular figures. Safety yellow and safety red appear only as status bands, and band thickness follows severity (raise from Star Atlas). Square or 2px corners. No gradients, glow, glass or eyebrow kickers.

STORY: Examiners see eight plates across three lines, and one carries a red band. The presenter scans that machine's tag and its 3D twin is overheating. Guided repair arrows walk through the fix until the band clears.

FIRST VIEWPORT: A plant header plate across the top: ForgeSight, Plant 04 / Pune, shift clock, fleet OEE, units against target, active alarms, and the primary "Open scanner" action on the right. Below it, the alarm strip. Then Line A/B/C rows of machine plates, each with a status band, name, stamped ID and five gauged fields. The layout unit is the marker's 3×3 code cell, so plates reflow by whole cells (raise from Crouwel).

SIGNATURE INTERACTION: Marker lock. Everything except the machine dims (raise from Streaming Wall) and the plate sheet rises like a tag being pulled. A single fault/what-if control drives the twin, gauges and plate together (raise from Variable Font). Motion: 180ms exponential ease-out; values tick without animation.

FORM: Asset Plate, position 3 of 7 on the grounded list. Seed key ed08bde9.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
