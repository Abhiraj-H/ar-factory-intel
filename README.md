# ForgeSight AR Factory Intelligence

Point a phone at a machine's asset tag and its live 3D twin stands on the tag. The model is animated and driven by a simulated plant: heat glow, vibration, smoke, a stack light, and guided repair arrows. No app install, headset, or backend service is needed. It works in the phone's browser on Android and iPhone.

## Live application

- [Plant board](https://ar-factory-intel.vercel.app/)
- [AR scanner](https://ar-factory-intel.vercel.app/scan) (open on a phone)
- [Asset tags to print](https://ar-factory-intel.vercel.app/marker)
- [Whole-plant 3D twin](https://ar-factory-intel.vercel.app/twin/PLANT) (no camera needed)

## What it does

- **One scanner, nine tags.** The scanner recognises all eight machine tags and a whole-plant tag at once, using AR.js barcode markers. Each tag carries a parity bit, so a misread cell is rejected instead of being mistaken for another machine.
- **Animated 3D twin per machine.** These are built in three.js: a CNC mill, a hydraulic press, a laser cutter with sparks, an assembly robot driven by inverse kinematics, a case packer, an injection moulder, a lathe, and a welding robot. Each has an ISA-style andon stack light, heat glow that follows temperature, shaking from vibration, smoke above the 82 °C limit, a floating asset plate, and a lockout tag during repair.
- **Whole-plant tag.** Three production lines appear in miniature, with every machine running live. Parts queue on conveyors between stations and output fills pallets. Tap a machine to inspect it.
- **Factory simulation.** Parts flow through three lines with buffers between machines, so a machine can be starved or blocked. Wear builds up over the shift and raises temperature and vibration, and faults trip machines. OEE is calculated live as availability × performance × quality.
- **Simulate a fault, then repair it.** Trigger a coolant failure, bearing wear, or a part jam, and watch the twin react and trip. A guided repair walks through lockout and the fix, with a 3D arrow on each part to check. A speed control shows the trade between throughput, heat, and wear.
- **One plant, one truth.** The simulation is deterministic and replayed from the start of the shift, so the phone, the laptop, and the API show the same numbers without a server. Faults you trigger apply to the device you trigger them on.
- **Plant board for the projector.** Live plant figures, active alarms, the event log, and each line's asset plates with work in progress between stations. A QR code opens the scanner on any phone.

## Run locally

Use Node.js 22.18 or later and npm. From the repository root:

```sh
cd ar-factory-intel
npm ci
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build`, then `npm start`. No API keys or database are needed. A-Frame, AR.js, and the camera calibration file ship in `public/vendor`, so the demo does not depend on a CDN.

## Run the AR demo

1. Print the tags from `/marker` at 100% scale, or open a tag full size on a second screen.
2. On a phone, open `/scan` on the deployed HTTPS site. The QR code on the plant board opens it.
3. Allow the camera and hold the phone 20 to 50 cm from a tag, with the whole black square in view.
4. Use **Simulate fault** in the sheet, watch the twin overheat and trip, then press **Guided repair** and follow the steps.
5. Scan the plant tag for the whole factory, and tap a machine to inspect it.

Phones only allow the camera over HTTPS, so use the deployed link rather than a local network address. On a laptop with no camera, the twin pages at `/twin/MACHINE-01` to `/twin/MACHINE-08` and `/twin/PLANT` show the same twins in 3D.

## Pages and API

| Route | What it is |
| --- | --- |
| `/` | Plant board |
| `/scan` | Phone AR scanner for every tag |
| `/twin/MACHINE-03`, `/twin/PLANT` | 3D twin with fault simulation, guided repair, and history |
| `/marker`, `/marker/MACHINE-03` | Printable asset tags |
| `/api/plant` | Whole-plant snapshot: machines, buffers, event log |
| `/api/machines`, `/api/machines?id=MACHINE-01` | Machine records, 14-day history, and live reading |
| `/api/predict?id=MACHINE-01` | Live failure risk and its inputs |

`/ar/MACHINE-01` links from the earlier version redirect to the scanner.

## How it works

```text
ar-factory-intel/
  lib/plant.ts          Machines, lines, and the order parts flow through them
  lib/sim/engine.ts     Deterministic one-second plant simulation and interventions
  lib/sim/store.ts      Live plant in the browser, shared by the pages and the 3D twins
  lib/sim/procedures.ts Guided repair steps, each pointing at a named part of the twin
  lib/markers.ts        Barcode tag encoding (ARToolKit 3x3 parity code)
  lib/twin/             three.js models, effects, plant overview, and A-Frame components
  lib/risk.ts           Failure risk score and limits
  components/           Plant board, scanner, twin page, and plate components
  public/markers/       Generated tag SVGs
  public/vendor/        A-Frame 1.6.0, AR.js 3.4.7, and the camera parameters, with licences
```

The failure risk score is the same everywhere:

```text
normalized temperature = clamp((temperature - 45) / 50, 0, 1)
normalized vibration   = clamp((vibration - 0.5) / 5.5, 0, 1)
risk = clamp(0.4 * normalized temperature + 0.3 * normalized vibration + 0.3 * (1 - OEE), 0, 1)
```

At 0.58 or above a machine is critical, and at 0.35 or above it needs attention. The safe limits are 82 °C and 4 mm/s. This is demonstration logic on simulated data. No trained prediction model or real sensors are connected.

## Tests

```sh
npm test         # simulation, risk model, and marker decoding
npm run lint
npm run typecheck
```

The marker tests port ARToolKit's own decoder and check every tag at every rotation. They also check that a single misread cell is never decoded as another machine, and that the SVGs in `public/markers` match the generator. The engine tests cover determinism, part conservation on every line, OEE bounds, and the fault-and-repair cycle.

## Regenerate markers

```sh
cd ar-factory-intel
npm run markers
```

## Deploy on Vercel

Import the repository into Vercel, choose **Next.js**, and set the **Root Directory** to `ar-factory-intel`. No environment variables are needed.

## Stack

Next.js 14, React 18, TypeScript, A-Frame 1.6, AR.js 3.4.7, three.js (bundled with A-Frame), Recharts, and lucide icons. Fonts are Barlow and Barlow Semi Condensed, self-hosted through `next/font`.

## Reports

- [Final report in Word format](output/docx/ForgeSight_AR_Factory_Intelligence_Project_Report.docx)
- [Final report in PDF format](output/pdf/ForgeSight_AR_Factory_Intelligence_Project_Report.pdf)

The reports describe the earlier version, which had pattern markers and a flat AR dashboard. `report_build/create_project_report.py` generates them with Python and `python-docx`.
