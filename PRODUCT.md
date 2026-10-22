# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: final-year capstone examiners watching a live demo. Printed markers sit on a desk and the presenter points a phone at them; the examiners have two to three minutes to be convinced. Secondary: the same examiners browsing the fleet dashboard on a laptop or projector.

The product is framed as a tool for a plant floor operator or maintenance technician inspecting machines with a phone, but nobody uses it in a real factory.

## Product Purpose

ForgeSight makes factory machines inspectable through a phone camera. Scanning a machine's marker shows that machine as a live 3D model with its health, output and failure risk. A simulated plant supplies the data.

Success means a demo that looks impressive, is easy to follow at a glance, and never fails in front of examiners. The presenter has confirmed that marks favour visual quality over backend depth.

## Positioning

A browser-only AR twin of a factory that needs no app install, headset or backend service. Any phone camera pointed at a printed marker brings up the machine it stands for.

## Operating Context

- Phone browsers only (Android Chrome and iPhone Safari). Headsets are out of scope.
- Printed paper markers or markers shown on a second screen, under classroom or expo lighting.
- A laptop or projector shows the fleet dashboard alongside the phone.
- The deployed HTTPS site is used for phone testing, because camera access needs a secure origin.

## Capabilities and Constraints

- Next.js 14 app deployed on Vercel. It has no database and needs no API keys.
- AR uses AR.js with A-Frame, through marker tracking. WebXR is not used because iPhone Safari does not support it.
- Eight demo machines across three lines (A, B, C) at "Plant 04 / Pune". IDs run MACHINE-01 to MACHINE-08.
- Telemetry is simulated, and the simulation should be deterministic so that several devices agree on what they show.
- Risk score formula: 40% temperature, 30% vibration, 30% (1 − OEE). Safe limits are 82 °C and 4 mm/s.

## Brand Commitments

The product name is ForgeSight. The user has stated that the current interface "looks too AI" and should be replaced.

## Evidence on Hand

- The demo dataset is `ar-factory-intel/lib/machines.json`, which is synthetic.
- The project reports are in `output/` and the original proposal is `AR_Factory_Intelligence_System_FULL.docx`.
- There are no real customers, plants or measurements, and the product must not claim any.

## Product Principles

1. The demo never dead-ends. Every AR state has a visible next step and a fallback that works without a camera.
2. Spectacle that carries meaning. Every animation, colour or effect in AR reflects real machine state.
3. Readable from arm's length. AR text and indicators must be legible on a phone held over a desk.
4. One plant, one truth. The phone, the laptop and the API show the same simulated numbers.
