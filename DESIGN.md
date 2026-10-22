---
name: ForgeSight
description: Every machine introduced by its own engraved asset plate; scan the printed tag and the machine comes alive.
colors:
  ground: "#cfd2cc"
  ground-deep: "#c2c6bf"
  plate: "#e4e6e1"
  plate-hi: "#eff1ec"
  well: "#c3c7c1"
  edge: "#8b908a"
  rule: "#b6bab4"
  ink: "#1b1d1c"
  ink-2: "#3d413f"
  ink-3: "#565b57"
  basalt: "#383c3b"
  basalt-deep: "#2b2f2e"
  basalt-ink: "#eceee9"
  basalt-muted: "#adb3ae"
  red: "#c4301c"
  red-ink: "#a3271a"
  red-wash: "#ecd5cf"
  amber: "#e0a40f"
  amber-ink: "#7d5400"
  amber-wash: "#ece0c2"
  green: "#2e7d3a"
  twin-body: "#c8cbc5"
  twin-orange: "#d95f26"
  guide-yellow: "#ffc21a"
typography:
  display:
    fontFamily: "Barlow, Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Barlow, Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Barlow, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.005em"
  field-value:
    fontFamily: "Barlow, Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  body:
    fontFamily: "Barlow, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Barlow Semi Condensed, Arial Narrow, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.05em"
  field-label:
    fontFamily: "Barlow Semi Condensed, Arial Narrow, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.06em"
rounded:
  none: "0px"
  plate: "2px"
spacing:
  hairline: "1px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  plate-inset: "20px"
  xl: "24px"
  gutter: "32px"
  gutter-mobile: "16px"
  flow-gap: "44px"
  page: "1440px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.plate-hi}"
    rounded: "{rounded.plate}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "#000000"
  button-light:
    backgroundColor: "{colors.plate-hi}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
    padding: "0 16px"
    height: "40px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
    padding: "0 16px"
    height: "40px"
  button-quiet-hover:
    backgroundColor: "{colors.plate-hi}"
  button-alarm:
    backgroundColor: "{colors.red}"
    textColor: "#ffffff"
    rounded: "{rounded.plate}"
    padding: "0 16px"
    height: "40px"
  button-alarm-hover:
    backgroundColor: "{colors.red-ink}"
  button-small:
    padding: "0 12px"
    height: "34px"
  icon-button:
    backgroundColor: "{colors.plate-hi}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
    size: "40px"
  plate:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
  plate-band-critical:
    backgroundColor: "{colors.red}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    padding: "10px 20px"
  plate-band-warning:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "6px 20px"
  plate-band-service:
    backgroundColor: "{colors.basalt}"
    textColor: "{colors.basalt-ink}"
    typography: "{typography.label}"
    padding: "4px 20px"
  state-chip:
    backgroundColor: "{colors.plate-hi}"
    textColor: "{colors.ink-2}"
    typography: "{typography.field-label}"
    rounded: "{rounded.plate}"
    padding: "4px 9px"
  state-chip-fault:
    textColor: "{colors.red-ink}"
  field:
    textColor: "{colors.ink}"
    typography: "{typography.field-value}"
    padding: "10px 20px 14px"
  gauge-track:
    backgroundColor: "{colors.well}"
    height: "6px"
  site-header:
    backgroundColor: "{colors.basalt}"
    textColor: "{colors.basalt-ink}"
    height: "64px"
  nav-link:
    textColor: "{colors.basalt-muted}"
    rounded: "{rounded.plate}"
    padding: "8px 12px"
  nav-link-active:
    textColor: "{colors.basalt-ink}"
  twin-tab:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.plate}"
    padding: "8px 12px"
  twin-tab-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.plate-hi}"
  count-badge:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
    padding: "2px 8px"
  count-badge-alarm:
    backgroundColor: "{colors.red}"
    textColor: "#ffffff"
  asset-tag:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
  asset-tag-head:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
    padding: "8px 12px"
---

# Design System: ForgeSight

## Overview

**Creative North Star: "The Asset Plate"**

ForgeSight is a wall of riveted rating plates. Every machine gets an anodised aluminium plate on a light machine-grey ground. Its name is etched in near-black Barlow, and its ID, model and serial are stamped in semi-condensed capitals. Readings sit in ruled label/value fields, the way a rating plate rules off power, year and serial. The printed AR tag is the same plate in paper form. The same plate is drawn onto a canvas and floats over the 3D twin, so the board, the phone sheet and the AR label all speak one language.

The ground is quiet so that state can be loud. Safety red and safety yellow appear only when there is something to report, and the band they paint across the top of a plate gets thicker as severity rises. A healthy plant reads as a calm field of grey plates with green lamp squares. When one plate fails, it carries a fat red band and a red outline ring, and nothing else on the screen competes with it. Density is high: five gauged fields per plate and eight plates over three lines, all on one board. Every one of those figures is set with tabular numerals.

The system refuses the dark neon SCADA dashboard with glass and glow, and it refuses the white SaaS KPI-tile template. Corners are square or 2px. Depth comes from the physical plate (an edge stroke, an inset highlight lip, a short drop shadow), never from blur or luminous colour.

**Key Characteristics:**
- Light machine-grey ground (`ground`) with slightly lighter aluminium plates (`plate`) and a basalt header plate.
- Barlow for names and values, Barlow Semi Condensed uppercase "stamps" for IDs, serials and field labels.
- Ruled field grids with 1px hairline rules (`rule`), two columns, and a full-width last field.
- A severity band whose thickness encodes severity, backed by icons, blinking lamps and thickened ticks, so state is never shown by colour alone.
- 2px corners everywhere; four fixing-hole rivets on board plates.
- One exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`) for all motion.

## Colors

The palette is a narrow, cool grey aluminium family with one dark basalt, plus three safety signals that are reserved for state.

### Primary
- **Etched Ink** (`ink`): plate names, field values, primary buttons, active tabs, line-letter blocks, numbered step squares, the asset-tag head, the focus ring and the selection highlight. Black (`#000`) appears only as the hover deepening of the primary button.

### Secondary
- **Header Basalt** (`basalt`, `basalt-deep`): the site header plate and its plant-stats strip, plus the service-severity band. `basalt-deep` draws the header's bottom edge and the recessed gauge track on basalt. The same colour is the dark machine paint in the 3D twin and the browser theme colour.
- **Basalt Ink / Basalt Muted** (`basalt-ink`, `basalt-muted`): text on basalt. Muted is used for inactive nav, stat labels and units, and full ink for values and the active nav underline.

### Tertiary (state signals only)
- **Safety Red** (`red`): critical bands, the fault lamp, gauge fill past its limit, the limit tick itself, the alarm count badge, the alarm button, and the critical plate's 2px outline ring. `red-ink` is the readable red for alarm values and the hover state of the alarm button. `red-wash` tints critical rows in the alarm list.
- **Safety Yellow** (`amber`): warning bands, starved/blocked lamps, gauge fill between warn and limit, the current repair-step mark, and twin guard paint and hazard tape. `amber-ink` is used for the warn tick, warning icons and the "tracking lost" text. `amber-wash` is the warning tint.
- **Run Green** (`green`): only the running lamp square in the state chip and the live indicator in the scanner.

### Neutral
- **Machine-Grey Ground** (`ground`): the page background, the camera gate and the scrollbar track. `ground-deep` sits behind the 3D viewer.
- **Aluminium Plate** (`plate`) and **Plate Highlight** (`plate-hi`): `plate` is the plate face. `plate-hi` is the inset top lip, the light button, chips, icon buttons, hover fills and the current repair step.
- **Recess Well** (`well`): gauge tracks and the neutral count badge.
- **Plate Edge** (`edge`): the 1px plate border, quiet-button and tab strokes, the dashed line-output box, buffer slots and the scrollbar thumb.
- **Hairline Rule** (`rule`): the lines between fields, panel-head dividers, list separators and chip strokes.
- **Ink 2 / Ink 3** (`ink-2`, `ink-3`): `ink-2` is secondary text and the default gauge fill. `ink-3` is stamps, labels, gauge target marks and the neutral lamp.

### 3D twin paint
- **Machine Body Grey** (`twin-body`, RAL 7035-like) for housings, with basalt for the dark parts, Safety Yellow for guards and **Robot Orange** (`twin-orange`) for robot arms. **Guide Yellow** (`guide-yellow`) is used for the repair arrow, its line and its 22% halo, all drawn on top of the scene without depth testing. The andon stack light uses red, amber and green lamps.

### Named Rules
**The State-Only Colour Rule.** Red, yellow and green appear only to report machine or plant state. No decorative accent exists. A healthy plate is grey, ink and one green square.

**The Never-Colour-Alone Rule.** Every severity signal carries a second channel. Bands carry an icon and text. The fault lamp blinks. The maintenance lamp is hatched. A gauge past its limit thickens its limit tick from 2px to 4px, and a critical plate gets a 2px outline ring.

## Typography

**Display Font:** Barlow (via `--font-plate`, with Arial fallback)
**Body Font:** Barlow
**Label/Mono Font:** Barlow Semi Condensed (via `--font-stamp`, with Arial Narrow fallback)

**Character:** Barlow's roots in highway and plate lettering give the engraved voice. The semi-condensed cut, set in caps with open tracking, reads as characters punched into metal. Every figure is tabular (`font-variant-numeric: tabular-nums` on body), so ticking values never jitter.

### Hierarchy
- **Display** (600, 1.875rem, 1.15, -0.01em): plant-stat figures in the header. It steps down to 1.5rem below 1180px and 1.375rem below 860px. The tags page h1 also uses this size.
- **Headline** (600, 1.375rem, 1.2): line headings (with the ink letter block), the twin viewer caption and the camera-gate title.
- **Title** (600, 1.25rem, 1.15, -0.005em): machine names on plates, asset tags and the scan sheet. Panel heads are 1.0625rem/600.
- **Field Value** (600, 1.375rem, 1.2, -0.01em): readings inside ruled fields. It drops to 1.125rem in the scan sheet. Units and notes sit beside it at 0.8125rem in `ink-3`.
- **Body** (400, 1rem, 1.5): prose, alarm text and steps. Measure is capped at 60–66ch.
- **Label / Stamp** (600, 0.8125rem, 0.05em, uppercase): IDs, models, serials, shift names, tab labels and severity bands (0.04em). Field labels are 0.75rem at 0.06em. Stamps on plate grounds carry an etched lip (`text-shadow: 0 1px 0 rgba(255,255,255,0.55)`), which is dropped on basalt and on the white asset tag.

### Named Rules
**The Stamp Follows Rule.** A stamp line identifies what sits above it. It goes under or beside its heading (name, then `MACHINE-03 · FL-3015 6KW`), never above as a kicker or eyebrow.

**The Tabular Figure Rule.** All numerals are tabular. Live values update in place, without number-roll animation.

## Layout

The page is centred at a maximum of 1440px with a 32px gutter, which becomes 16px below 860px. The board is a vertical stack with a 36px gap (28px on mobile). The top row splits active alarms and the event log 1.7fr : 1fr. Each production line is a row with three station columns and a 128px "shipped" output box, separated by 44px gaps. Inside each gap is a buffer: an arrow, a WIP count and 2×N 7px slot squares. A 2px ink rule under the line head closes the line's title.

The plate's internal inset is 20px, and the scan sheet tightens it to 12–14px. Fields form a two-column ruled grid, and the last field (failure risk) spans both columns. The twin page puts a sticky viewer beside a 360px-minimum side column (1.55fr : 1fr).

Breakpoints:
- **1180px:** the board top stacks, line rows become three columns with the output box spanning full width as a horizontal strip, and the twin page goes single-column with a static viewer.
- **860px:** the header wraps and nav moves to its own scrolling row, plant stats form a 2×N grid, line flows stack to one column, and the buffer turns horizontal with a rotated arrow.
- **420px:** the scan sheet's four-field row becomes 2×2.

Divergence from the direction contract: the contract asked for plates that reflow by whole 3×3 marker cells. The build reflows by grid columns (3 stations + output, then 3, then 1). The 3×3 cell survives in the brand mark, the reticle and the tag, not in the layout grid.

## Elevation & Depth

Depth is physical and shallow: plates are bolted to the ground, not floating. A board plate combines a 1px `edge` border, an inset 1px `plate-hi` top lip and a two-part drop shadow. Recesses (gauge tracks) are inset. No blur, glass or glow is used anywhere in the 2D interface.

### Shadow Vocabulary
- **Plate** (`box-shadow: inset 0 1px 0 var(--plate-hi), 0 1px 2px rgba(20,22,21,0.14), 0 8px 18px -12px rgba(20,22,21,0.35)`): every plate at rest.
- **Critical ring** (`box-shadow: 0 0 0 2px var(--red), 0 8px 18px -12px rgba(20,22,21,0.35)`): a plate whose severity is critical, with the border also turned red.
- **Gauge recess** (`box-shadow: inset 0 1px 1px rgba(0,0,0,0.2)`): gauge tracks on plate grounds. Removed on basalt.
- **Reticle stroke** (`box-shadow: 0 0 0 1px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(0,0,0,0.35)`): a hairline that keeps the white reticle readable on any camera image.

### Named Rules
**The Bolted Plate Rule.** Shadows never respond to hover or lift a plate. State changes the band, the border ring and the fills, never the elevation.

## Shapes

Corners are 2px on plates, buttons, chips, tabs, badges, the viewer and asset tags. Lamp squares, line letters, step marks, buffer slots and gauge bars are fully square. Board plates carry four fixing-hole rivets (radial-gradient holes, 6px in from each corner). The overlay plates (scan bar, scan sheet) drop the rivets because they are pulled sheets, not mounted plates. Status lamps are 8px squares, never dots. Hairlines are 1px. The line-head rule and the active-nav underline are 2px. The line-output box is dashed to read as an unplated slot.

The brand mark is the AR marker itself: a solid square frame around a 3×3 code field, drawn crisp-edged in a 6×6 viewBox.

## Components

### Buttons
Solid, blunt and compact.
- **Shape:** 2px corners, 40px minimum height, 16px horizontal padding, Barlow 600 at 0.9375rem, with an optional leading 8px-gap icon.
- **Primary:** ink fill with `plate-hi` text. Hover deepens to black.
- **Light:** `plate-hi` fill (hover goes to white). Used on basalt, for example "Open scanner".
- **Quiet:** transparent with an `edge` stroke. Hover fills `plate-hi` and darkens the stroke to `ink-3`.
- **Alarm:** red fill with white text. Hover goes to `red-ink`. Used only for fault actions.
- **Small:** 34px tall with 12px padding. **Disabled:** 0.45 opacity with a not-allowed cursor.
- **Transitions:** background, border and colour at 180ms on the system ease. Focus is a 2px ink outline at a 2px offset, switching to a `basalt-ink` outline inside the header.
- **Icon button:** a 40px square with a `plate-hi` face and an `edge` stroke (34px in sheet actions).

### Chips
- **State chip:** `plate-hi` face, `rule` stroke, 0.75rem stamped caps, and a leading 8px lamp square. The lamp is green for running, amber for starved or blocked, ink/amber 45° hatching for maintenance, and `ink-3` for idle or unknown. Fault turns the stroke red and the text `red-ink`, and the lamp blinks red (`steps(2)`, 1s).
- **Count badge:** `well` face with bold figures. With an alarm it turns red with white figures.

### Cards / Containers (the Plate)
- **Corner Style:** 2px.
- **Background:** `plate` on the `ground`.
- **Shadow Strategy:** the plate stack (see Elevation).
- **Border:** 1px `edge`, red on critical plates.
- **Anatomy, top to bottom:**
  1. **Severity band**, when present: a full-bleed strip carrying an icon and the alarm text.
  2. **Head:** the name as a title, a stamped ID and model, and the state chip on the right.
  3. **Ruled fields:** Good parts, OEE, Temperature, Vibration, and a full-width Failure risk.
  4. **Foot:** stamped S/N, year and power, with "3D twin" and "Tag" links that get a `plate-hi` fill and underline on hover.
- **Internal Padding:** 20px horizontally, 14–16px vertically.

### Severity Band (signature)
- **Thickness follows severity:** service is 4px vertical padding on basalt, warning is 6px on amber with ink text, and critical is 10px on red with white text (8px inside the scan sheet).
- **Icons:** Wrench, TriangleAlert and OctagonAlert at 16px with a 2.4 stroke.
- **Normal state:** a normal plate has no band.
- **Canvas label:** the AR label follows the same rule (no band, 22px amber, 64px red with white caps text).
- **3D mini tag:** the mini tag over each machine is filled red, amber or plate with an ink frame.

### Gauge (signature)
- **Track:** a 6px recessed `well` bar under each field value.
- **Fill:** scales from the left, `ink-2` by default.
- **Ticks:**
  - `ink-3` 1px target marks, at 80% for parts and 85% for OEE.
  - An `amber-ink` 2px warn tick.
  - A red 2px limit tick. Past the limit, the fill turns red and the limit tick becomes a 4px ink bar.
- **Warn band:** between warn and limit the fill is amber.
- **On basalt:** the track becomes `basalt-deep` with no inset and a `basalt-ink` fill.
- **Motion:** the fill glides at 400ms on the system ease, while the numbers above it tick without animation.

### Navigation
- **Site header:** a 64px basalt plate holding the brand mark and the "ForgeSight" name (700, 1.25rem), then a stamped plant label, nav links in `basalt-muted` (hover goes to `basalt-ink` with a 6% white fill), and the Light "Open scanner" button.
- **Active link:** `basalt-ink` text with a 2px inset underline.
- **Plant stats:** a five-column stat strip with 10% white hairlines between cells.
- **Mobile:** the plant label hides, the nav scrolls on its own row, and the stats become 2×N.
- **Twin tabs:** stamped-cap tabs on `plate` with an `edge` stroke and a leading severity square (red, amber or `ink-3`). The active tab is an ink fill with `plate-hi` text.
- **History tabs:** a segmented control with an ink selected segment.

### Inputs / Fields
- **Range:** the speed slider uses `accent-color: ink`, with a right-aligned 1.125rem tabular output.
- **Data fields:** fields are read-only ruled `dt`/`dd` pairs, not form inputs. Alarmed values turn `red-ink`.

### Lists
- **Alarm list:** rows use a 20px icon column and ruled separators. Critical rows get the `red-wash` tint and a red icon; warning icons are `amber-ink`.
- **Event log:** a 72px stamped time column. Critical entries are `red-ink` at 600, warning entries ink at 500, and info entries `ink-2`.
- **Repair steps:** 26px square marks. The current step has a `plate-hi` face and an amber mark with an ink stroke. A done step has an ink mark.

### AR Overlay (Scanner)
- **Page:** the camera paints behind a transparent page on a black root. The UI is fixed, pointer-transparent and safe-area padded.
- **Scan bar:** a rivetless plate with a title, a stamp, icon buttons and a status chip with a green live lamp. It dims to 0.82 opacity when a tag is locked.
- **Reticle:** the tag's own geometry. A 3px 90% white square at min(62vw, 44vh) frames a 1px 3×3 inner grid, which breathes between 0.35 and 1 opacity over 2.4s.
- **On lock:** a radial vignette centred on the tracked tag fades in over 260ms (transparent to 55% black), and the scan sheet rises 24px over 220ms.
- **Scan sheet:** a rivetless plate, at most 62vh tall, with its own scrolling. It holds a severity band, a head, a four-across readout (2×2 at 420px and below) and actions.
- **Canvas label:** the AR label reuses the plate anatomy. That means rivets, the band rule, the name with a right-aligned ID, and four ruled fields in muted caps over ink values.

### Asset Tag (print)
- **Face:** a white plate with a 1px ink border.
- **Head:** an ink head bar with the white brand mark and 0.08em stamped caps.
- **Marker:** a pixelated square marker image.
- **Body:** a ruled body with the name and a stamped `dl`.
- **Print rules:**
  - Page: A4 with 12mm margins and a white background.
  - Hidden: header, intro, links and controls.
  - Grid: tags print two per row with 10mm gaps and `break-inside: avoid`. A single tag prints 140mm wide.
  - Colour: the head bar forces `print-color-adjust: exact`.

### Motion
- **Easing:** one curve, `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Durations:** 180ms for control state, 220ms for the sheet rise and the scan bar, 260ms for the lock vignette, and 400ms for gauge fills.
- **Loops:** only two exist, the fault lamp blink and the reticle breathing.
- **Reduced motion:** `prefers-reduced-motion` clamps every animation and transition to 1ms.

## Do's and Don'ts

### Do:
- **Do** put every machine on a plate in this order: severity band, name, stamped ID, state chip, ruled fields, stamped serial foot.
- **Do** encode severity by band thickness (4px service, 6px warning, 10px critical padding) and pair every colour signal with an icon, a blink, hatching or a thickened tick.
- **Do** set IDs, serials, field labels and tabs in Barlow Semi Condensed 600 uppercase at 0.04–0.08em, directly under or beside what they identify.
- **Do** keep all figures tabular and let values tick in place.
- **Do** use the single system ease for all motion and keep durations between 180ms and 400ms.
- **Do** draw 3D-world labels with the plate fonts and plate anatomy so the AR world and the board match.

### Don't:
- **Don't** use red, amber or green for decoration, branding or emphasis. They are reserved for state.
- **Don't** use gradient fills, glow, glass or blur on surfaces. The only gradients in the system are physical: rivet holes, maintenance hatching, and the lock vignette that dims the camera.
- **Don't** round corners beyond 2px, or draw status lamps as dots.
- **Don't** place a stamped line above a heading as a kicker or eyebrow.
- **Don't** lift plates on hover or add elevation as a state signal.
- **Don't** add a dark-mode SCADA treatment or white KPI tiles. The ground is always machine grey and the header is always basalt.
