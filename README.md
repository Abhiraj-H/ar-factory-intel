# ForgeSight AR Factory Intelligence

A mobile web AR prototype for inspecting factory machines through their own visual markers. The project includes a Next.js application, eight marker targets, synthetic machine telemetry, and the project reports.

## Live application

- [Production floor](https://ar-factory-intel.vercel.app/)
- [Machine marker library](https://ar-factory-intel.vercel.app/marker)
- [Example AR scanner](https://ar-factory-intel.vercel.app/ar/MACHINE-01)

## Features

- Eight demo assets across three production lines, with machine search and status filters.
- A unique AR.js pattern and printable SVG for every asset.
- An A-Frame dashboard attached to the selected machine marker, with scaling, rotation, and reset controls.
- Synthetic production, temperature, and vibration updates, with abnormal-condition warnings.
- Production, OEE, downtime, defect rate, and a transparent risk score.
- A 14-day temperature history graph and a dashboard preview when camera tracking is unavailable.

## Run locally

Use Node.js 20 or later and npm. From the repository root:

```sh
cd ar-factory-intel
npm ci
npm run dev
```

Open http://localhost:3000. For a production build:

```sh
cd ar-factory-intel
npm run build
npm start
```

No API keys or database are required for the demo.

## Try the AR flow

1. Open the marker library on another screen or print an individual marker.
2. Open the matching machine scanner on your phone; for example, use `MACHINE-01` with `/ar/MACHINE-01`.
3. Allow camera access and keep the complete marker visible in the camera view.
4. Inspect the dashboard, adjust its scale or orientation, and open the history panel.

Use the deployed HTTPS link for phone testing. Camera access needs a secure origin and browser permission. `localhost` works for development on the same device; a plain HTTP LAN address does not provide that secure origin on a phone.

## Repository layout

```text
ar-factory-intel/                   Next.js application
  app/                             Pages and API routes
  components/                      Fleet grid, AR experience, and KPI panel
  lib/                             Types, telemetry generator, and demo dataset
  public/markers/                  Eight SVG targets and eight pattern files
  scripts/generateMarkers.mjs      Reproducible marker generator
  types/aframe.d.ts                A-Frame JSX element declarations
output/docx/                       Editable final project report
output/pdf/                        PDF final project report
report_build/                      Report generation source
AR_Factory_Intelligence_System_FULL.docx   Original project proposal
```

The original proposal describes a broader system. The final project report documents the delivered web prototype.

## API routes

| Route | Response |
| --- | --- |
| `/api/machines` | All eight demo machine records |
| `/api/machines?id=MACHINE-01` | One machine and its history |
| `/api/predict?id=MACHINE-01` | Risk score, status, and input factors |
| `/marker` | Marker gallery |
| `/marker/MACHINE-01` | Individual printable marker |
| `/ar/MACHINE-01` | Scanner for that machine's marker |

## Demo data and risk score

Baseline telemetry is stored in `ar-factory-intel/lib/machines.json`. Client-side simulation updates selected readings during inspection. History contains fourteen demo days from September 2026.

The risk formula in `lib/generateData.ts` is:

```text
normalized temperature = clamp((temperature - 45) / 50, 0, 1)
normalized vibration   = clamp((vibration - 0.5) / 5.5, 0, 1)
risk = clamp(0.4 * normalized temperature
           + 0.3 * normalized vibration
           + 0.3 * (1 - OEE), 0, 1)
```

Risk is rounded to two decimal places. Values of at least `0.58` are critical, values of at least `0.35` are attention, and lower values are healthy. This is demonstration logic using synthetic data; no trained failure prediction model or real factory sensors are connected.

## Regenerate markers

Run from the application directory:

```sh
cd ar-factory-intel
node scripts/generateMarkers.mjs
```

The script writes the matching `MACHINE-01` through `MACHINE-08` SVG and `.patt` assets under `public/markers/`.

## Deploy on Vercel

Import this repository into Vercel, select **Next.js**, and set the **Root Directory** to `ar-factory-intel`. Use `npm run build` as the build command. The current demo does not require environment variables.

## Stack

Next.js 14, React 18, TypeScript, Tailwind CSS, AR.js, A-Frame, Recharts, and Vercel. The AR libraries are loaded in the scanner through browser scripts.

## Reports

- [Final report in Word format](output/docx/ForgeSight_AR_Factory_Intelligence_Project_Report.docx)
- [Final report in PDF format](output/pdf/ForgeSight_AR_Factory_Intelligence_Project_Report.pdf)

`report_build/create_project_report.py` uses Python with `python-docx`. Its PDF export and layout verification used the Codex document renderer. The finished reports are included for readers who do not have that renderer.
