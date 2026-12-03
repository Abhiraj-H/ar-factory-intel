# ForgeSight: Augmented Reality Digital Twins for Factory Machine Inspection Using Deterministic Replay Simulation

**Abhiraj Hiwale**, Dept. of CSE (AI & ML), Pimpri Chinchwad College of Engineering, Pune, India, abhiraj.hiwale23@pccoepune.org  
**Gargee Wagh**, Dept. of CSE (AI & ML), Pimpri Chinchwad College of Engineering, Pune, India, gargee.wagh23@pccoepune.org  
**Aaryan Zapate**, Dept. of CSE (AI & ML), Pimpri Chinchwad College of Engineering, Pune, India, aaryan.zapate23@pccoepune.org  
**Diya Kote**, Dept. of CSE (AI & ML), Pimpri Chinchwad College of Engineering, Pune, India, diya.kote23@pccoepune.org  
**Dr. Mukta Jamage**, Dept. of IT, Pimpri Chinchwad College of Engineering, Pune, India, mukta.jamage@pccoepune.org  

---

## Abstract

*Augmented reality (AR) and digital twins can help shop-floor staff inspect and maintain machines, but most systems need a dedicated headset, a native app, or a live connection to plant historians and cloud services. This paper presents ForgeSight, an AR inspection system that runs entirely in a phone's web browser on both Android and iOS. When the phone camera sees a printed asset tag, the system places an animated 3D twin of that machine on the tag. The twin shows the machine's state through industrial cues: an ISA-style andon stack light, heat glow, vibration, smoke above the temperature limit, and step-by-step repair arrows tied to named parts. The data come from a deterministic discrete-time simulation of an eight-machine, three-line plant that every device replays from the start of the current shift. As a result, phones, laptops, and the REST API all show the same plant state with no backend state store. Tags use ARToolKit's 3×3 parity barcode, and an exhaustive analysis shows that every single-cell or three-cell misread is rejected. We also describe fixes to the camera pipeline that remove the aspect-ratio distortion common in browser marker tracking. On 30 simulated shifts, a full 8-hour replay costs 37.0 ms (1.28 µs per plant-second), and part conservation and OEE bounds hold in every case. Further experiments measure how line speed trades throughput against wear and how much warning a fixed-threshold alarm gives before a trip.*

**Index Terms**—Augmented reality, digital twin, WebAR, fiducial markers, deterministic simulation, overall equipment effectiveness, predictive maintenance, Industry 4.0.

---

## I. Introduction

Unplanned downtime is one of the largest controllable losses in discrete manufacturing. Industry 4.0 programmes [1], [2] aim to cut it with cyber-physical systems that make each machine's condition visible and actionable. Two technologies are central to that goal. *Digital twins* are virtual counterparts of physical assets kept in step with their state [3]–[5]. *Augmented reality* overlays computer-generated content on the user's view of the real world [6], [7]. Together they promise a technician who can point a device at a machine and see its health, history, and the next repair step in place. Studies of AR-assisted maintenance report shorter task times and fewer errors than paper manuals [8], [9].

Industrial AR is still mostly confined to pilot projects. Head-mounted displays are expensive and need per-device management. Native mobile apps must be installed and kept up to date on every phone. Browser AR standards such as WebXR are not available in iPhone Safari, which shuts out a large share of personal devices. Digital twin platforms also usually assume live connections to PLCs, historians, and cloud databases, which makes prototyping, teaching, and demonstration hard.

This paper presents **ForgeSight**, a system that removes these dependencies. Its design rests on three ideas:

1. **Install-free marker AR in the browser.** ForgeSight uses AR.js [10] on A-Frame [11] and three.js [12], all served from the application's own origin. Any phone with a camera and a modern browser works, including iOS Safari.
2. **Deterministic replay as a consistency mechanism.** The plant simulation is a pure function of wall-clock time and the shift index. Every client reconstructs the same plant state locally, so there is no server-side state store, database, or synchronisation protocol. We call this property *one plant, one truth*.
3. **Twins whose visual effects carry state.** Each animation, colour, and particle effect is driven by a simulated physical quantity and follows established industrial conventions (andon lights, lockout/tagout [13]), so the AR view reads as instrumentation rather than decoration.

The contributions of this paper are:

- An architecture for install-free, cross-platform AR digital twins that needs no backend state (Section III).
- A deterministic, seeded discrete-time plant model with buffers, wear, thermal and vibration dynamics, faults, maintenance, and live OEE, together with an analysis of its replay cost (Section IV).
- A marker design and decoding analysis for ARToolKit 3×3 parity codes, and camera-pipeline corrections for aspect-ratio and orientation errors in browser marker tracking (Section V).
- A visual encoding of machine state on procedurally built twins, and a guided repair procedure anchored to named twin parts (Section VI).
- A quantitative evaluation of correctness, performance, marker robustness, the speed–wear trade-off, and alarm lead time (Section VIII).

## II. Related Work

### A. Augmented Reality in Manufacturing and Maintenance

Azuma's survey [6] defined AR as combining real and virtual content, registered in 3D and interactive in real time. Milgram and Kishino [14] placed AR on the reality–virtuality continuum. Ong *et al.* [15] and Nee *et al.* [7] surveyed AR across design, assembly, and maintenance, and identified robust tracking and authoring cost as the main obstacles. Palmarini *et al.* [9] reviewed 30 AR maintenance studies and found that most relied on marker tracking and head-mounted or tablet hardware. Henderson and Feiner [8] showed that AR documentation reduced head movement and task localisation time in armoured-vehicle maintenance. Mourtzis *et al.* [16] applied AR to remote maintenance in robotics. ForgeSight shares these aims but targets commodity phones without any install.

### B. Digital Twins

Grieves and Vickers [3] framed the digital twin as a virtual product model linked to its physical counterpart throughout its lifecycle. Kritzinger *et al.* [4] distinguished *digital models*, *digital shadows*, and *digital twins* by the direction of data flow, and Tao *et al.* [5] surveyed industrial applications. Lee *et al.* [2] proposed the 5C architecture for cyber-physical production systems. In Kritzinger's taxonomy, ForgeSight's twins are digital models driven by a simulation, with a manual feedback path: operator interventions change the local simulation state. The architecture keeps the state source behind a narrow interface (Section III), so a live data feed could replace the simulator.

### C. Fiducial Markers and Mobile AR Tracking

Kato and Billinghurst's ARToolKit [17] introduced square-marker tracking with template patterns. ARTag [18] replaced templates with error-correcting binary codes. AprilTag [19] and ArUco [20] improved code design and occlusion handling. Wagner *et al.* [21] showed natural-feature tracking on mobile phones. Browser AR began with systems such as Argon [22], and Qiao *et al.* [23] surveyed Web AR and identified computation limits and fragmentation across browsers as the main obstacles. ForgeSight uses ARToolKit's 3×3 parity matrix code through AR.js, which runs ARToolKit compiled to WebAssembly. We analyse that code's error behaviour for the specific set of tags deployed.

### D. Condition Monitoring and OEE

Overall equipment effectiveness (OEE), the product of availability, performance, and quality, comes from Total Productive Maintenance [24]. Condition-based maintenance relies on temperature and vibration trends [25], [26], and ISO 10816-3 [27] specifies vibration severity in mm/s RMS. ForgeSight's risk score is an interpretable weighted combination of these signals. It is not a trained prognostic model, and we make no claim of predictive accuracy on real equipment.

### E. Deterministic Simulation for Consistency

Lockstep networked games keep many clients consistent by running the same deterministic simulation on each one and exchanging only inputs [28]. ForgeSight applies this idea to a plant twin. Because the system has no shared inputs, the only common input is the clock, and consistency comes from deterministic replay alone.

## III. System Architecture

Fig. 1 shows the architecture. ForgeSight is a Next.js 14 application written in TypeScript, about 4,500 lines of application code excluding tests. It has three client surfaces and a small read-only API, all built on the same simulation module.

```
 ┌────────────────────────── Any client (phone / laptop / server) ─────────────────────────┐
 │                                                                                          │
 │  Wall clock ──► shiftAt(t) ──► seed = k·2654435761 ──► createPlant ──► stepPlant × N      │
 │                                                              │                           │
 │                                     ┌────────────────────────┴───────────┐               │
 │                                     ▼                                    ▼               │
 │                          Browser store (250 ms tick)              API routes (Node)      │
 │                          useSyncExternalStore                     /api/plant             │
 │                          readFrame() for 3D @ 60 fps              /api/machines          │
 │                                     │                             /api/predict           │
 │          ┌──────────────────────────┼───────────────────────┐                            │
 │          ▼                          ▼                       ▼                            │
 │   Plant board (/)          AR scanner (/scan)        3D twin page (/twin/:id)            │
 │   OEE, alarms, events      AR.js + A-Frame + 9       Same twin, no camera,               │
 │   line buffers, QR         barcode markers           orbit / pinch                       │
 └──────────────────────────────────────────────────────────────────────────────────────────┘
```

***Fig. 1.** ForgeSight architecture. Every surface derives plant state from the same deterministic simulation keyed on wall-clock time. No database or shared server state exists.*

**Plant board (`/`).** A dashboard for a laptop or projector. It shows plant OEE, good parts against target, active alarms ranked by severity, the shift event log, and each line's machines with the work-in-progress buffers between them. A QR code opens the scanner on a phone.

**AR scanner (`/scan`).** One A-Frame scene registers nine barcode markers: eight machine tags and one whole-plant tag. When a tag is detected, the matching twin appears on it, and a bottom sheet shows gauges for temperature, vibration, and risk, along with fault-injection and guided-repair controls.

**Twin page (`/twin/:id`).** The same twins rendered without a camera, for laptops and as a fallback when camera access is denied or unavailable.

![Plant board](figures/plant_board.jpg)
![Laser cutter twin during coolant loss](figures/twin_m03.jpg)
![Whole-plant twin](figures/twin_plant.jpg)

***Fig. 2.** ForgeSight user interface: plant board, M03 twin during coolant loss, and the whole-plant twin. The PDF/LaTeX version also contains the state-machine, marker, pipeline, OEE and temperature figures.*

**API.** Three stateless routes (`/api/plant`, `/api/machines`, `/api/predict`) replay the simulation to the request time and return JSON. Because the replay is deterministic, the server returns the same values the clients display.

**Client store.** In the browser, one module-level store holds the plant state. A 250 ms timer advances the simulation to the current wall-clock second and publishes an immutable snapshot to React through `useSyncExternalStore`. The 3D components do not go through React. Each animation frame they call `readFrame()`, which returns the live machine state and the fraction of a second elapsed since the last step, so motion is interpolated smoothly between 1 Hz simulation steps.

All third-party runtime code is self-hosted: A-Frame 1.6.0 (1.41 MB), AR.js 3.4.7 (1.68 MB), and the ARToolKit camera calibration file.

## IV. Deterministic Plant Simulation

### A. Plant Model

The simulated plant ("Plant 04") has eight machines on three serial lines (Table I). Each machine is described by an ideal cycle time $c$, a nominal temperature $T_0$ and vibration $V_0$, a wear rate $r$, and an initial wear $w_0$. Machines on a line are connected by finite buffers of capacity $B = 8$, each initialised half full at the start of a shift.

**TABLE I. Simulated Plant Configuration**

| Line | Flow (upstream → downstream) | Machine kinds | $c$ (s) |
|---|---|---|---|
| A – Sheet metal | M03 → M02 → M01 | Laser cutter, hydraulic press, CNC mill | 6.0, 6.0, 6.2 |
| B – Moulding & assembly | M06 → M04 → M05 | Injection moulder, 6-axis robot, case packer | 7.5, 7.0, 6.8 |
| C – Turning & welding | M07 → M08 | CNC lathe, MIG welding robot | 8.0, 7.6 |

### B. Time Base and Seeding

One simulation step is one second of plant time. Shifts last 8 h and start at 06:00, 14:00, and 22:00 IST. For a wall-clock time $t$ in milliseconds, the shift index is

$$k = \left\lfloor \frac{t - \Delta}{8 \cdot 3600 \cdot 1000} \right\rfloor ,$$

where $\Delta$ is the shift-start offset from the UTC epoch. The pseudo-random generator is mulberry32, seeded with $k \cdot 2654435761 \bmod 2^{32}$ (Knuth's multiplicative hash). The generator uses only 32-bit integer operations (`Math.imul`, shifts, and XOR), so it produces identical sequences in every JavaScript engine. To obtain the plant state at time $t$, a client creates the shift's initial state and applies $\lfloor (t - t_{\text{start}})/1000 \rfloor$ steps. Clients that stay open advance incrementally and apply only the new seconds.

### C. Material Flow

Within each line, machines are updated from downstream to upstream, so a part can move into a buffer slot freed earlier in the same second. A machine that is not holding a part takes one from its upstream buffer; the first machine on the line draws from unlimited raw stock. If the buffer is empty, the machine is *starved*. While running, a machine's progress advances by $s/c$ per second, where $s \in [0.6, 1.25]$ is its speed setting. A finished part is released downstream, or shipped if the machine is last on the line. If the downstream buffer is full, the machine is *blocked*. A part is scrapped with probability

$$p_{\text{scrap}} = 0.004 + 0.05\,w^2 .$$

### D. Wear, Thermal, and Vibration Dynamics

While running, wear grows as $w \leftarrow \min(1, w + r s^2)$, so running faster costs wear quadratically. Temperature and vibration follow first-order lags toward targets that depend on wear and speed:

$$T^\* = T_0 + 18w + 14(s-1) + 38\,\mathbb{1}_{\text{coolant}} + 14\,\mathbb{1}_{\text{overheat}},$$

$$T_{n+1} = T_n + \alpha (T^\* - T_n) + \varepsilon_T, \quad \varepsilon_T \sim \mathcal{U}(-0.12, 0.12),$$

$$V^\* = V_0 + 2.2w^2 + 1.2(s-1) + 5.5\,\mathbb{1}_{\text{bearing}},$$

with $\alpha = 0.012$ while running, $0.006$ while stopped (when the target relaxes 55% of the way toward a 31 °C ambient), and $0.07$ under coolant loss. Vibration uses a rate of 0.15, or 0.08 under a developing bearing fault. A machine *trips* at $T \geq 96$ °C (over-temperature) or $V \geq 6.2$ mm/s (bearing). Separate alarm limits of 82 °C and 4 mm/s, with hysteresis of 2 °C and 0.3 mm/s, raise warnings without stopping the machine.

### E. Faults and Maintenance

A running machine develops a condition (coolant loss or bearing degradation) with a per-second hazard that grows with its risk score $R$ (Section IV-F):

$$h = 1.2 \times 10^{-5} + 9 \times 10^{-4} \max(0, R - 0.42).$$

The condition chosen is coolant loss if the excess temperature exceeds four times the vibration, and bearing degradation otherwise. Part jams occur with probability $8 \times 10^{-6}$ per second. A tripped machine waits 240 s for technician dispatch, then 150 s of service. A machine whose wear reaches 0.92 enters 180 s of planned maintenance. Either form of service resets wear to 0.04. For repeatable demonstrations, one *scheduled incident* removes coolant from M03 every 12 min, so the same red alarm appears on every screen at the same moment.

### F. OEE and Failure Risk

With elapsed time $t$, downtime $D$, good parts $g$, scrap $q$, and $n = g+q$:

$$A = \frac{t-D}{t}, \qquad P = \frac{n \cdot c / s_{\max}}{t-D}, \qquad Q = \frac{g}{n}, \qquad \text{OEE} = A \cdot P \cdot Q .$$

Performance is measured against the fastest permitted cycle ($s_{\max} = 1.25$), so a machine running flat out at nominal speed scores $P = 0.8$. The risk score is an interpretable weighted index:

$$R = \mathrm{clip}\!\left(0.4\,\hat{T} + 0.3\,\hat{V} + 0.3\,(1-\text{OEE})\right), \quad \hat{T} = \mathrm{clip}\!\left(\tfrac{T-45}{50}\right), \quad \hat{V} = \mathrm{clip}\!\left(\tfrac{V-0.5}{5.5}\right).$$

A machine's status is *attention* at $R \geq 0.35$ and *critical* at $R \geq 0.58$. A hysteresis band of 0.03 stops a machine near a threshold from flickering between states. Any tripped machine is critical.

### G. Interventions

The phone and twin page let a user inject coolant loss or bearing degradation, jam a machine, change its speed, and run a guided repair (Section VI-C). Interventions change only the local copy of the plant on the device where they are made; other devices continue the canonical replay. This keeps the system free of shared state while still letting a presenter show the full fault-to-repair cycle. Section IX discusses the consequence.

## V. Marker Design and AR Tracking

### A. Barcode Tag Encoding

Template-pattern markers are easily confused when many tags must be recognised at once. ForgeSight therefore uses ARToolKit's `AR_MATRIX_CODE_3x3_PARITY65` barcode. A 3×3 grid has three orientation corners: top-left and bottom-left black, bottom-right white. The six remaining cells carry a 5-bit identifier and one parity bit, giving 32 valid codes, of which nine are deployed (codes 1–8 for the machines and 16 for the plant). Tags are generated as SVG on a 16-unit integer grid: a 2-unit white quiet zone, a 3-unit black border, and a 3×3 code area of 2-unit cells, so the code occupies half of the black square (AR.js `patternRatio = 0.5`). All white cells are emitted as a single path so anti-aliasing cannot leave seams between neighbouring cells. Printed tags carry the machine's asset plate data alongside the code.

### B. Camera Pipeline Corrections

We identified three problems in the default AR.js camera pipeline on phones and fixed each one.

1. **Aspect-ratio distortion.** ARToolKit processes a fixed 4:3 frame. AR.js stretches frames of other aspect ratios to fit. A 16:9 frame squeezed into 4:3 is scaled horizontally by $(4/3)/(16/9) = 0.75$, so a square tag looks 25% narrow and every estimated pose is tilted. We replaced the frame-copy routine so that it *centre-crops* the largest 4:3 (landscape) or 3:4 (portrait) region before computing luminance, which preserves square geometry.
2. **Orientation misdetection.** AR.js infers portrait or landscape from the CSS box of the video element, which can disagree with the camera stream. A wrong guess rotates the frame and lays twins on their sides. We derive the orientation from the stream's intrinsic `videoWidth` and `videoHeight` and update the tracker whenever it changes.
3. **Excessive zoom and sensor cropping.** AR.js fills the screen height, which on a tall phone shows only the middle third of the picture. It also requests a landscape resolution, which can make the browser crop the portrait sensor image. We fit the whole camera frame to the viewport, as a camera app's 4:3 mode does. We then align the WebGL canvas exactly over the region the tracker sees, and wrap `getUserMedia` to request the resolution in the page's own orientation with `resizeMode: "none"`.

Marker poses are smoothed over 6 frames with a tolerance of 0.01 and a threshold of 2. The scanner tracks all nine tags at once and gives focus to the most recently found one.

## VI. Digital Twins and Visual Encoding

### A. Procedural Machine Models

The eight twins are built procedurally in three.js from primitives (boxes, cylinders, and tori with physically based materials), so the client downloads no external 3D assets. Each model exposes named *anchors* (`panel`, `coolant`, `drive`, `work`) and a list of "hot" materials, and animates through its work cycle according to the machine's live progress. Examples include the mill spindle plunging, the press ram stroking, sparks on the laser and welder, and a 6-axis assembly robot whose arm follows its target through an analytic two-link inverse kinematics solution.

### B. State-to-Visual Mapping

Table II lists how simulated quantities drive visual effects. Every effect is tied to a state variable, so the twin can be read like a gauge.

**TABLE II. Mapping of Machine State to Twin Effects**

| State variable | Visual effect | Rule |
|---|---|---|
| Machine state / status | ISA-style andon stack light [29] | Red flashing at 2 Hz: tripped. Amber flashing at 0.8 Hz: in maintenance. Red steady: critical or developing fault. Amber steady: attention, starved, or blocked. Green: running normally |
| Temperature $T$ | Emissive heat glow on hot parts | Intensity $1.6\,h^2$, $h = \mathrm{clip}((T-66)/28)$ |
| Temperature $T \geq 82$ °C | Smoke particles | Emission rate $2 + 6h$ per second |
| Vibration $V$ | Body shake while running | Amplitude $0.0032 \max(0, V - 2.4)$ |
| Cycle progress, speed | Work-cycle animation, sparks | Spark rate scaled by speed |
| Lockout | Red lockout tag on panel | Shown while isolated [13] |
| Repair step | Pulsing yellow bracket + arrow | Placed on the step's anchor |

A floating asset plate above each twin shows the machine ID, state, temperature, vibration, and OEE, redrawn at 2 Hz to a canvas texture. Each plate sits high enough to clear the stack light so it never hides the machine's own alarm signal. The *whole-plant* tag shows all three lines in miniature, with parts moving on conveyors between stations and pallets filling with output. Tapping a machine (a pointer release within 10 px of the press) raycasts into the scene and opens that machine's sheet.

### C. Guided Repair

When a user starts a repair, the system chooses a four-step procedure from the fault or condition: over-temperature recovery, vibration recovery, jam clearance, or preventive service. Step text uses part names for the machine kind (for example, "Inspect the spindle bearing" on the mill and "Inspect the joint 2 gearbox" on the robot). Every procedure begins with *stop and lock out* and ends with *remove lockout and restart*, following lockout/tagout practice [13]. Each step names an anchor, and the twin draws a pulsing bracket and an outlined arrow over that part. The asset plate moves aside during the repair so it cannot hide the highlighted part. Moving past the first step puts the machine into a locked-out state. Completing the repair restarts it serviced, while cancelling restores its previous fault.

## VII. Implementation and Testing

ForgeSight is deployed on Vercel. It needs no environment variables, API keys, or database. Phones grant camera access only on secure origins, so AR testing uses the deployed HTTPS site. The automated test suite (Node's built-in runner, 31 tests in 7 suites, run time about 0.29 s) covers:

- **Determinism:** two independent replays to the same instant produce deeply equal snapshots.
- **Conservation:** over 3,600 s, the parts entering each line equal the parts shipped, scrapped, buffered, or in process.
- **OEE bounds:** $A, P, Q, \text{OEE} \in [0,1]$ for every machine over a full shift.
- **Fault–repair cycle:** coolant loss trips M03 on over-temperature in under 60 s, and a guided repair returns it to healthy below the 82 °C limit.
- **Marker decoding:** a TypeScript port of ARToolKit's `get_matrix_code()` decodes every tag at all four rotations, and the shipped SVGs match the generator byte for byte.
- **Shift clock and risk model:** shift boundaries in IST, and agreement between stored and computed risk.

## VIII. Evaluation

All simulation experiments ran on an Apple M4 under Node.js 26. Unless stated otherwise, each configuration was run for 30 full shifts with consecutive seeds.

### A. Replay Cost

A cold start at the end of a shift is the worst case, when a client must replay all 28,800 steps. That replay took **37.0 ± 0.3 ms** (95th percentile 37.5 ms, maximum 37.9 ms), or **1.28 µs per plant-second** for eight machines. In normal operation the client store advances one step per wall-clock second, so the steady-state cost is negligible. Because cost grows linearly with elapsed shift time and resets at each shift boundary, it is bounded regardless of how long the system runs.

### B. Plant Behaviour and Bottleneck Propagation

**TABLE III. Per-Machine OEE over 30 Shifts (Scheduled Incident Enabled, $s = 1$)**

| Machine | Line | Availability | Performance | Quality | OEE |
|---|---|---|---|---|---|
| M03 Laser cutter | A (head) | 0.458 | 0.677 | 0.996 | 0.309 |
| M02 Hydraulic press | A | 0.987 | 0.313 | 0.984 | 0.304 |
| M01 CNC mill | A (tail) | 0.991 | 0.318 | 0.984 | 0.310 |
| M06 Injection moulder | B (head) | 0.967 | 0.737 | 0.982 | 0.701 |
| M04 Assembly robot | B | 0.988 | 0.662 | 0.985 | 0.645 |
| M05 Packaging cell | B (tail) | 0.984 | 0.637 | 0.982 | 0.615 |
| M07 Lathe | C (head) | 0.981 | 0.783 | 0.983 | 0.755 |
| M08 Welding robot | C (tail) | 0.972 | 0.738 | 0.982 | 0.705 |
| **Plant mean** | | | | | **0.543 ± 0.004** |

Table III shows starvation spreading down Line A. The scheduled coolant incident trips the head machine (M03) about 40 times per shift, which cuts its availability to 0.458. The downstream press and mill keep availability near 0.99 but run out of parts, so their performance falls to about 0.31. Across the plant, machines spent 74.3% of the time running, 16.6% starved, 0.7% blocked, 4.7% tripped, and 3.7% in maintenance. With the scheduled incident disabled, plant OEE rises to 0.665 ± 0.005 and shipped parts rise from 8,395 ± 66 to 10,284 ± 74 per shift, an 18.4% loss caused by a single upstream fault pattern. The twins show this effect directly: the amber "starved" light on M02 and M01 appears whenever M03's light flashes red.

### C. Speed–Wear Trade-off

**TABLE IV. Effect of Uniform Line Speed (30 Shifts, Scheduled Incident Disabled)**

| Speed $s$ | Shipped / shift | Plant OEE | Mean $T$ (°C) | Planned services | Trips | Downtime / machine (min) | Scrap |
|---|---|---|---|---|---|---|---|
| 0.60 | 6,416 | 0.416 | 56.7 | 3.5 | 5.7 | 6.1 | 1.69% |
| 0.80 | 8,398 | 0.545 | 60.0 | 7.7 | 5.5 | 7.5 | 1.75% |
| 1.00 | 10,284 | 0.665 | 62.7 | 14.9 | 5.8 | 10.5 | 1.76% |
| 1.10 | 11,287 | 0.734 | 64.0 | 18.3 | 5.5 | 11.5 | 1.81% |
| 1.25 | 12,451 | 0.805 | 66.1 | 25.3 | 5.1 | 13.8 | 1.85% |

Raising speed from 0.6 to 1.25 increases throughput by 94%. Because wear grows with $s^2$, planned maintenance becomes 7.2 times more frequent, downtime per machine more than doubles, mean temperature rises by 9.4 °C, and scrap rises slightly. Unplanned trips stay roughly constant: wear-triggered planned maintenance resets machines before wear-driven risk can raise the incident hazard much. Within a single shift, then, speed buys throughput at the cost of maintenance labour rather than breakdowns. The upward trend in OEE comes partly from measuring performance against $s_{\max}$ (Section IV-F). This is the trade the speed control in the AR sheet lets a user explore.

### D. Fault Progression and Alarm Lead Time

We injected each condition at $t = 300$ s into 20 independent shifts per machine and measured the time to trip (Table V).

**TABLE V. Time from Injected Condition to Trip (s, Mean ± SD, 20 Trials)**

| Machine | $T_0$ (°C) | Coolant loss → trip | Bearing → trip | 82 °C alarm → trip |
|---|---|---|---|---|
| M03 Laser cutter | 62 | 13.4 ± 0.7 | 13.1 ± 0.8 | 9.3 |
| M06 Injection moulder | 64 | 10.6 ± 0.6 | 10.4 ± 0.9 | 8.1 |
| M08 Welding robot | 60 | 16.4 ± 0.9 | 17.6 ± 1.3 | 10.6 |
| M02 Hydraulic press | 55 | 29.3 ± 2.7 | 17.4 ± 1.2 | 19.0 |
| M07 Lathe | 54 | 45.3 ± 5.0 | 21.0 ± 0.8 | 30.8 |
| M01 CNC mill | 52 | 5 of 20 tripped; plateau 95.0 °C | 28.6 ± 1.7 | — |
| M05 Packaging cell | 42 | 1 of 20 tripped; plateau 90.4 °C | 68.1 ± 75.5 | — |
| M04 Assembly robot | 45 | 0 of 20 tripped; plateau 86.5 °C | 55.8 ± 73.2 | — |

Two findings matter for design. First, a fixed absolute alarm limit gives very different warning times across machines. Hot-running machines (M03, M06, M08) cross 82 °C only **8–11 s** before tripping, which is too little time for a technician to act. Cooler machines get 19–31 s. Second, cool-running machines that lose coolant settle above the 82 °C alarm limit (smoke and red status) but below the 96 °C trip, so they stay in a hazardous state for a long time. Both findings argue for alarms based on rate of change or on the margin to the trip limit for each machine, rather than a single absolute limit. Industrial alarm-management guidance makes the same recommendation [29].

### E. Marker Misread Robustness

We flipped every combination of $k$ cells in each of the nine deployed tags and decoded the result with the ARToolKit decoder port (Table VI). A decoded code that is not one of the nine deployed codes is ignored by the scanner, because no marker is registered for it.

**TABLE VI. Decoding Outcome Under $k$ Misread Cells (9 Tags × $\binom{9}{k}$ Patterns)**

| $k$ | Patterns | Rejected | Unassigned code (ignored) | **Wrong deployed tag** |
|---|---|---|---|---|
| 1 | 81 | 81 (100%) | 0 | **0 (0%)** |
| 2 | 324 | 125 (38.6%) | 139 (42.9%) | **60 (18.5%)** |
| 3 | 756 | 756 (100%) | 0 | **0 (0%)** |

No single-cell or three-cell error can show the wrong machine, because the parity bit catches any odd number of data-bit errors and a corrupted orientation corner leaves no valid orientation. Two-cell errors are the weakness: 18.5% of them decode to another deployed tag. The current assignment (codes 1–8 and 16) was chosen for simplicity. Choosing nine of the 32 codes to maximise pairwise distance would lower this rate, which we leave to future work.

## IX. Discussion and Limitations

**Simulated data.** All telemetry is synthetic. The risk score is a transparent weighted index chosen for interpretability. It is not a trained or validated prognostic model, and no claim is made about its accuracy on real equipment. The simulation's thermal and vibration constants were tuned to give legible behaviour in a demonstration, not identified from real machines.

**Local interventions.** Deterministic replay keeps all devices consistent only while no one intervenes. A fault injected on one phone diverges that phone from the canonical plant until the next shift boundary or a page reload. Lockstep-style broadcasting of interventions [28] would restore consistency, at the cost of a small relay service.

**Replay scaling.** Replay cost grows with machine count and elapsed shift time. Periodic checkpoints (for example, a serialised state every hour) would bound cold-start cost for larger plants while keeping determinism.

**Marker tracking.** Fiducial markers need line of sight, adequate lighting, and a flat printed tag. In a real plant, tags would face dirt, glare, and occlusion. Codes with larger Hamming distance [19], [20] or natural-feature tracking [21] would be more robust, at the cost of compatibility with AR.js.

**On-device performance.** All timings above were measured on a laptop CPU. Rendering frame rate, cold-start replay time, and marker detection range on phones have not yet been measured systematically.

**User evaluation.** We have not run a controlled user study. A within-subjects comparison of task time and error rate for AR-guided repair against a paper procedure, following [8], is the main item of future work.

**Path to a live twin.** All surfaces read state through one store interface (`readFrame`, `usePlant`) and three JSON endpoints. Replacing the simulator with an OPC UA or MQTT feed would change only that module, turning the system from a digital model into a digital shadow in Kritzinger's terms [4].

## X. Conclusion

ForgeSight shows that a cross-platform AR digital twin of a factory can run entirely in a phone's browser, with no app install, headset, or backend state. Deterministic replay of a seeded plant simulation lets phones, laptops, and the API agree on every number. A full-shift replay costs 37 ms on a laptop CPU, and tests confirm part conservation and OEE bounds. The ARToolKit parity barcode rejects all single-cell misreads, and the camera-pipeline corrections remove the aspect-ratio distortion common in browser marker tracking. The evaluation also shows that a fixed absolute temperature alarm leaves hot-running machines with under 11 s of warning. Future work will add on-device performance measurement, a controlled user study, a distance-optimised tag code set, synchronised interventions, and a live sensor feed.

## Acknowledgment

The authors thank the Department of Computer Science and Engineering (Artificial Intelligence and Machine Learning), Pimpri Chinchwad College of Engineering, Pune, for its support and for the facilities used in this work.

## References

[1] H. Lasi, P. Fettke, H.-G. Kemper, T. Feld, and M. Hoffmann, "Industry 4.0," *Bus. Inf. Syst. Eng.*, vol. 6, no. 4, pp. 239–242, 2014.

[2] J. Lee, B. Bagheri, and H.-A. Kao, "A cyber-physical systems architecture for Industry 4.0-based manufacturing systems," *Manuf. Lett.*, vol. 3, pp. 18–23, 2015.

[3] M. Grieves and J. Vickers, "Digital twin: Mitigating unpredictable, undesirable emergent behavior in complex systems," in *Transdisciplinary Perspectives on Complex Systems*, F.-J. Kahlen, S. Flumerfelt, and A. Alves, Eds. Cham, Switzerland: Springer, 2017, pp. 85–113.

[4] W. Kritzinger, M. Karner, G. Traar, J. Henjes, and W. Sihn, "Digital twin in manufacturing: A categorical literature review and classification," *IFAC-PapersOnLine*, vol. 51, no. 11, pp. 1016–1022, 2018.

[5] F. Tao, H. Zhang, A. Liu, and A. Y. C. Nee, "Digital twin in industry: State-of-the-art," *IEEE Trans. Ind. Informat.*, vol. 15, no. 4, pp. 2405–2415, Apr. 2019.

[6] R. T. Azuma, "A survey of augmented reality," *Presence: Teleoperators Virtual Environ.*, vol. 6, no. 4, pp. 355–385, Aug. 1997.

[7] A. Y. C. Nee, S. K. Ong, G. Chryssolouris, and D. Mourtzis, "Augmented reality applications in design and manufacturing," *CIRP Ann.*, vol. 61, no. 2, pp. 657–679, 2012.

[8] S. Henderson and S. Feiner, "Exploring the benefits of augmented reality documentation for maintenance and repair," *IEEE Trans. Vis. Comput. Graphics*, vol. 17, no. 10, pp. 1355–1368, Oct. 2011.

[9] R. Palmarini, J. A. Erkoyuncu, R. Roy, and H. Torabmostaedi, "A systematic review of augmented reality applications in maintenance," *Robot. Comput.-Integr. Manuf.*, vol. 49, pp. 215–228, Feb. 2018.

[10] AR.js Org, "AR.js: Augmented reality on the web," version 3.4.7. [Online]. Available: https://github.com/AR-js-org/AR.js

[11] A-Frame, "A-Frame: A web framework for building virtual reality experiences," version 1.6.0. [Online]. Available: https://aframe.io

[12] three.js, "three.js: JavaScript 3D library." [Online]. Available: https://threejs.org

[13] Occupational Safety and Health Administration, "The control of hazardous energy (lockout/tagout)," 29 CFR 1910.147.

[14] P. Milgram and F. Kishino, "A taxonomy of mixed reality visual displays," *IEICE Trans. Inf. Syst.*, vol. E77-D, no. 12, pp. 1321–1329, Dec. 1994.

[15] S. K. Ong, M. L. Yuan, and A. Y. C. Nee, "Augmented reality applications in manufacturing: A survey," *Int. J. Prod. Res.*, vol. 46, no. 10, pp. 2707–2742, 2008.

[16] D. Mourtzis, V. Zogopoulos, and E. Vlachou, "Augmented reality application to support remote maintenance as a service in the robotics industry," *Procedia CIRP*, vol. 63, pp. 46–51, 2017.

[17] H. Kato and M. Billinghurst, "Marker tracking and HMD calibration for a video-based augmented reality conferencing system," in *Proc. 2nd IEEE ACM Int. Workshop Augmented Reality (IWAR)*, 1999, pp. 85–94.

[18] M. Fiala, "ARTag, a fiducial marker system using digital techniques," in *Proc. IEEE Comput. Soc. Conf. Comput. Vis. Pattern Recognit. (CVPR)*, 2005, vol. 2, pp. 590–596.

[19] E. Olson, "AprilTag: A robust and flexible visual fiducial system," in *Proc. IEEE Int. Conf. Robot. Autom. (ICRA)*, 2011, pp. 3400–3407.

[20] S. Garrido-Jurado, R. Muñoz-Salinas, F. J. Madrid-Cuevas, and M. J. Marín-Jiménez, "Automatic generation and detection of highly reliable fiducial markers under occlusion," *Pattern Recognit.*, vol. 47, no. 6, pp. 2280–2292, Jun. 2014.

[21] D. Wagner, G. Reitmayr, A. Mulloni, T. Drummond, and D. Schmalstieg, "Pose tracking from natural features on mobile phones," in *Proc. 7th IEEE/ACM Int. Symp. Mixed Augmented Reality (ISMAR)*, 2008, pp. 125–134.

[22] B. MacIntyre, A. Hill, H. Rouzati, M. Gandy, and B. Davidson, "The Argon AR web browser and standards-based AR application environment," in *Proc. 10th IEEE Int. Symp. Mixed Augmented Reality (ISMAR)*, 2011, pp. 65–74.

[23] X. Qiao, P. Ren, S. Dustdar, L. Liu, H. Ma, and J. Chen, "Web AR: A promising future for mobile augmented reality—State of the art, challenges, and insights," *Proc. IEEE*, vol. 107, no. 4, pp. 651–666, Apr. 2019.

[24] S. Nakajima, *Introduction to TPM: Total Productive Maintenance*. Cambridge, MA, USA: Productivity Press, 1988.

[25] A. K. S. Jardine, D. Lin, and D. Banjevic, "A review on machinery diagnostics and prognostics implementing condition-based maintenance," *Mech. Syst. Signal Process.*, vol. 20, no. 7, pp. 1483–1510, Oct. 2006.

[26] R. K. Mobley, *An Introduction to Predictive Maintenance*, 2nd ed. Oxford, U.K.: Butterworth-Heinemann, 2002.

[27] *Mechanical Vibration — Evaluation of Machine Vibration by Measurements on Non-Rotating Parts — Part 3: Industrial Machines with Nominal Power Above 15 kW and Nominal Speeds Between 120 r/min and 15 000 r/min When Measured In Situ*, ISO 10816-3:2009, 2009.

[28] P. Bettner and M. Terrano, "1500 archers on a 28.8: Network programming in Age of Empires and beyond," presented at the Game Developers Conf. (GDC), 2001.

[29] *Management of Alarm Systems for the Process Industries*, ANSI/ISA-18.2-2016, International Society of Automation, 2016.
