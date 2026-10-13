from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "docx" / "ForgeSight_AR_Factory_Intelligence_Project_Report.docx"

NAVY = "0B1620"
BLUE = "174B72"
CYAN = "1C8FC4"
PALE = "EAF3F8"
LIGHT = "F4F7F9"
MID = "D7E1E7"
TEXT = "19242C"
MUTED = "53636D"


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_cell_margins(cell, top=100, start=120, bottom=100, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_cell_border(cell, color=MID, sz="6"):
    tc_pr = cell._tc.get_or_add_tcPr()
    borders = tc_pr.first_child_found_in("w:tcBorders")
    if borders is None:
        borders = OxmlElement("w:tcBorders")
        tc_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = qn(f"w:{edge}")
        el = borders.find(tag)
        if el is None:
            el = OxmlElement(f"w:{edge}")
            borders.append(el)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), sz)
        el.set(qn("w:color"), color)


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_cell_text(cell, text, bold=False, color=TEXT, size=9, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.text = ""
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text)
    r.bold = bold
    r.font.name = "Aptos"
    r.font.size = Pt(size)
    r.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    set_cell_margins(cell)
    set_cell_border(cell)


def set_column_widths(table, widths):
    for row in table.rows:
        for idx, width in enumerate(widths):
            row.cells[idx].width = Inches(width)


def add_table(doc, headers, rows, widths):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    set_column_widths(table, widths)
    header = table.rows[0]
    set_repeat_table_header(header)
    for i, label in enumerate(headers):
        set_cell_shading(header.cells[i], NAVY)
        set_cell_text(header.cells[i], label, bold=True, color="FFFFFF", size=9,
                      align=WD_ALIGN_PARAGRAPH.CENTER)
    for row_index, row in enumerate(rows):
        cells = table.add_row().cells
        fill = "FFFFFF" if row_index % 2 == 0 else PALE
        for i, value in enumerate(row):
            set_cell_shading(cells[i], fill)
            align = WD_ALIGN_PARAGRAPH.CENTER if i == 0 and len(value) < 18 else WD_ALIGN_PARAGRAPH.LEFT
            set_cell_text(cells[i], value, size=8.7, align=align)
    doc.add_paragraph().paragraph_format.space_after = Pt(3)
    return table


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = paragraph.add_run("Page ")
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor.from_string(MUTED)
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    paragraph._p.append(field)


def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style=f"Heading {level}")
    p.paragraph_format.space_before = Pt(14 if level == 1 else 9)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    r.font.color.rgb = RGBColor.from_string("000000")
    return p


def add_body(doc, text, after=6):
    p = doc.add_paragraph(style="Body Text")
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.12
    p.add_run(text)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    p.add_run(text)
    return p


def add_number(doc, text, number):
    p = doc.add_paragraph(style="Body Text")
    p.paragraph_format.left_indent = Inches(0.25)
    p.paragraph_format.first_line_indent = Inches(-0.2)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run(f"{number}. ")
    run.bold = True
    p.add_run(text)
    return p


def add_caption(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(8)
    r = p.add_run(text)
    r.italic = True
    r.font.size = Pt(8.5)
    r.font.color.rgb = RGBColor.from_string(MUTED)
    return p


def add_break(doc):
    doc.add_page_break()


def build_report():
    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = Inches(0.72)
    sec.bottom_margin = Inches(0.65)
    sec.left_margin = Inches(0.78)
    sec.right_margin = Inches(0.78)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Aptos"
    normal.font.size = Pt(10)
    normal.font.color.rgb = RGBColor.from_string(TEXT)
    styles["Body Text"].font.name = "Aptos"
    styles["Body Text"].font.size = Pt(10)
    styles["Body Text"].font.color.rgb = RGBColor.from_string(TEXT)
    for name, size in (("Heading 1", 16), ("Heading 2", 12)):
        st = styles[name]
        st.font.name = "Aptos Display"
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = RGBColor.from_string("000000")
    if "Report Subtitle" not in [s.name for s in styles]:
        st = styles.add_style("Report Subtitle", WD_STYLE_TYPE.PARAGRAPH)
        st.font.name = "Aptos"
        st.font.size = Pt(13)
        st.font.color.rgb = RGBColor.from_string(MUTED)

    # Footer applies throughout.
    footer = sec.footer
    footer_p = footer.paragraphs[0]
    footer_p.text = "ForgeSight AR Factory Intelligence"
    footer_p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    for run in footer_p.runs:
        run.font.name = "Aptos"
        run.font.size = Pt(8)
        run.font.color.rgb = RGBColor.from_string(MUTED)
    add_page_number(footer.add_paragraph())

    # Cover page.
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(118)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    r = p.add_run("FORGESIGHT")
    r.bold = True
    r.font.name = "Aptos Display"
    r.font.size = Pt(15)
    r.font.color.rgb = RGBColor.from_string(CYAN)
    p = doc.add_paragraph(style="Title")
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(10)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    r = p.add_run("AR Factory Intelligence Project Report")
    r.font.name = "Aptos Display"
    r.font.size = Pt(30)
    r.font.bold = True
    r.font.color.rgb = RGBColor.from_string("000000")
    p = doc.add_paragraph(style="Report Subtitle")
    p.paragraph_format.space_after = Pt(32)
    p.add_run("Mobile augmented reality inspection with machine specific markers and synthetic industrial telemetry")
    cover = doc.add_table(rows=4, cols=2)
    cover.alignment = WD_TABLE_ALIGNMENT.LEFT
    set_column_widths(cover, [1.55, 4.6])
    for row, label, value in zip(cover.rows,
                                 ["Project type", "Platform", "Deployment", "Report date"],
                                 ["Final year AR VR prototype", "Next.js web application", "Vercel production deployment", "25 September 2026"]):
        set_cell_shading(row.cells[0], NAVY)
        set_cell_text(row.cells[0], label, bold=True, color="FFFFFF", size=9)
        set_cell_shading(row.cells[1], PALE)
        set_cell_text(row.cells[1], value, size=9)
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(42)
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("Live application: https://ar-factory-intel.vercel.app")
    r.font.size = Pt(10)
    r.font.color.rgb = RGBColor.from_string(BLUE)

    add_break(doc)

    add_heading(doc, "Abstract")
    add_body(doc, "ForgeSight is a mobile-first augmented reality factory intelligence prototype. It allows a user to select a demo asset, open a device camera, scan that asset's unique visual marker, and view a floating dashboard anchored to the detected marker. The dashboard exposes production, overall equipment effectiveness, downtime, defect rate, temperature, vibration, a 14-day historical trend, and a deterministic failure-risk score. The deployed application models eight factory assets across three production lines and is intended for demonstration, coursework evaluation, and iterative product validation.")
    add_body(doc, "The implementation intentionally uses synthetic, deterministic data rather than live industrial data. The risk value is a transparent weighted score, not a trained predictive-maintenance model. This makes the project reproducible and appropriate for a minimal web AR prototype while keeping the distinction between a demonstration and a production industrial system clear.")
    add_heading(doc, "Project Objectives")
    for item in [
        "Create a responsive factory dashboard that summarizes the condition of eight demo machines.",
        "Provide a camera-based AR inspection experience that associates a dashboard with a physical marker.",
        "Give every demo machine a unique printable and scannable target so the recognition flow is one-to-one.",
        "Simulate live operating changes and show clear abnormal-condition warnings.",
        "Provide a historical temperature graph and a transparent risk-scoring method.",
        "Deploy the prototype through a public HTTPS link suitable for mobile browser testing.",
    ]:
        add_bullet(doc, item)
    add_heading(doc, "Scope")
    add_body(doc, "The delivered scope is a browser-based prototype. It does not connect to PLCs, IoT sensors, a database, a trained machine-learning model, or an enterprise maintenance system. Those integrations are future extensions, not current capabilities.")

    add_heading(doc, "Problem Statement")
    add_body(doc, "Machine information is often separated from the physical asset being inspected. An operator may need to move between equipment, dashboards, and records before deciding whether an issue requires attention. ForgeSight explores whether machine context can be presented directly in the camera view, reducing the distance between a physical inspection target and its operational indicators.")

    add_break(doc)

    add_heading(doc, "System Overview")
    add_body(doc, "The system combines a web dashboard, static machine data, API routes, a browser camera session, AR.js pattern recognition, and an A-Frame 3D scene. The dashboard is rendered as a texture in the scene and is attached to the relevant marker. HTML controls remain available for a responsive fallback and for opening the historical graph.")
    add_table(doc,
              ["Layer", "Implementation", "Purpose"],
              [
                  ["User interface", "Next.js 14 App Router and React", "Fleet overview, machine search, filtering, AR routes, marker pages, and accessible controls."],
                  ["AR scene", "A-Frame and AR.js", "Camera rendering, marker tracking, 3D dashboard placement, and marker-found events."],
                  ["Machine identity", "Eight AR.js pattern markers", "Maps each MACHINE-01 through MACHINE-08 target to its own scanner route."],
                  ["Telemetry", "Static JSON with client-side simulation", "Provides reproducible production, OEE, temperature, vibration, downtime, defects, and history."],
                  ["Risk logic", "Deterministic weighted formula", "Converts temperature, vibration, and OEE into a visible risk score and status."],
                  ["Visualization", "Recharts", "Renders the interactive 14-day temperature trend in the KPI panel."],
                  ["Hosting", "Vercel", "Provides the public HTTPS deployment needed for browser camera access."],
              ], [1.05, 2.05, 3.55])
    add_caption(doc, "Table 1. Implementation architecture of the delivered prototype.")
    add_heading(doc, "User Flow", level=2)
    for number, item in enumerate([
        "Open the production-floor dashboard and select a demo machine.",
        "Open the corresponding scanner route and allow camera access in a compatible mobile browser.",
        "Display or print the matching marker from the marker library.",
        "Point the camera at the full marker until tracking is detected.",
        "Inspect the anchored KPI dashboard, use touch gestures to scale or rotate it, and open the history panel when needed.",
        "Observe live synthetic updates and the warning state when temperature and vibration become abnormal.",
    ], 1):
        add_number(doc, item, number)

    add_break(doc)

    add_heading(doc, "Data Model and Risk Method")
    add_body(doc, "Each machine record contains a machine identifier, name, production line, output, target, efficiency, OEE, downtime, defect rate, temperature, vibration, a status, maintenance date, failure-risk value, and fourteen daily history points. The dataset is generated deterministically, so the same baseline values are available after refresh and in each deployment.")
    add_table(doc,
              ["Field", "Example", "Use in the interface"],
              [
                  ["machineId", "MACHINE-03", "Selects the machine route and matching AR pattern file."],
                  ["production and target", "1,172 / 1,400", "Shows current output progress."],
                  ["oee", "0.80", "Shows overall equipment effectiveness and contributes to risk."],
                  ["temperature and vibration", "92 C and 3.3 mm/s", "Shows condition readings and drives warnings."],
                  ["downtimeMinutes", "35 min", "Shows current lost production time."],
                  ["history", "14 daily points", "Feeds the temperature trend graph."],
              ], [1.45, 1.55, 3.65])
    add_caption(doc, "Table 2. Core machine telemetry used by the prototype.")
    add_heading(doc, "Transparent Failure Risk Score", level=2)
    add_body(doc, "The risk score is calculated from normalized temperature, normalized vibration, and the inverse of OEE. The formula is deliberately simple so its behavior can be inspected during a demo:")
    formula = doc.add_paragraph()
    formula.alignment = WD_ALIGN_PARAGRAPH.CENTER
    formula.paragraph_format.space_after = Pt(8)
    run = formula.add_run("Risk = 0.40 x normalized temperature + 0.30 x normalized vibration + 0.30 x (1 - OEE)")
    run.bold = True
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor.from_string(BLUE)
    add_body(doc, "A risk value of 0.58 or above is labelled critical, 0.35 to 0.57 is labelled attention, and lower values are labelled healthy. The score illustrates explainable decision logic; it must not be interpreted as a validated prediction of equipment failure.")
    add_heading(doc, "Demo Assets", level=2)
    add_table(doc,
              ["Machine", "Asset", "Line", "Initial status"],
              [
                  ["MACHINE-01", "CNC Mill", "Line A", "Healthy"],
                  ["MACHINE-02", "Hydraulic Press", "Line A", "Healthy"],
                  ["MACHINE-03", "Laser Cutter", "Line A", "Critical"],
                  ["MACHINE-04", "Assembly Robot", "Line B", "Healthy"],
                  ["MACHINE-05", "Packaging Cell", "Line B", "Attention"],
                  ["MACHINE-06", "Injection Molder", "Line B", "Critical"],
                  ["MACHINE-07", "Lathe Station", "Line C", "Healthy"],
                  ["MACHINE-08", "Welding Robot", "Line C", "Attention"],
              ], [1.35, 2.25, 1.05, 2.0])

    add_break(doc)

    add_heading(doc, "Augmented Reality Interaction")
    add_body(doc, "Each asset has an AR.js pattern definition and a matching SVG marker. The marker pages can be printed or displayed on a second screen. When the camera recognizes a marker, the corresponding A-Frame marker entity becomes visible and the KPI dashboard appears as a panel in the scene. The dashboard faces the viewer and supports scale and orientation adjustments through touch gestures and desktop pointer controls.")
    add_heading(doc, "Marker Library", level=2)
    add_body(doc, "The marker library is available at /marker and lists the eight targets. Individual pages follow the route /marker/MACHINE-XX. Scanner routes follow /ar/MACHINE-XX and load the matching /markers/MACHINE-XX.patt file. This route-level relationship prevents a shared generic marker from being used for multiple assets in the demo.")
    add_heading(doc, "Camera and Responsive Behavior", level=2)
    add_body(doc, "The application requests the environment-facing camera where supported. It sizes the camera frame according to the camera and viewport aspect ratios to avoid the extreme crop observed during early testing. A visible fallback enables a dashboard preview if camera access or marker tracking is not available, which preserves a demonstrable interface in constrained environments.")
    add_heading(doc, "Dashboard Capabilities", level=2)
    for item in [
        "Live synthetic production changes at a short interval.",
        "Temperature and vibration can enter an abnormal band, triggering a critical warning banner.",
        "A health badge reflects healthy, attention, or critical status.",
        "A historical dialog presents a 14-day temperature area chart with average and peak readings.",
        "The fleet page provides machine search and status filters for rapid selection.",
    ]:
        add_bullet(doc, item)

    add_break(doc)

    add_heading(doc, "Implementation Details")
    add_table(doc,
              ["Route or component", "Responsibility"],
              [
                  ["app/page.tsx", "Renders the production-floor landing page and fleet summary."],
                  ["components/MachineGrid.tsx", "Renders searchable, filterable machine cards and navigation links."],
                  ["app/ar/[machineId]/page.tsx", "Provides a dynamic AR scanner route for one machine."],
                  ["components/ARExperience.tsx", "Coordinates camera permission, AR scripts, marker binding, live simulation, and gestures."],
                  ["components/KPIPanel.tsx", "Shows KPI metrics, warning state, risk display, and the Recharts history dialog."],
                  ["app/api/machines/route.ts", "Returns all machines or an individual machine record."],
                  ["app/api/predict/route.ts", "Returns the deterministic risk result and status."],
                  ["scripts/generateMarkers.mjs", "Generates the unique marker assets and pattern files."],
              ], [2.25, 4.4])
    add_caption(doc, "Table 3. Principal routes and source components.")
    add_heading(doc, "Technology Selection", level=2)
    add_body(doc, "Next.js was selected because it keeps the user interface and API routes in a single TypeScript project. AR.js and A-Frame were selected because they allow image-pattern tracking and a WebGL scene inside a mobile browser, avoiding native application packaging for this prototype. Recharts provides a compact charting layer. The deployment uses Vercel, which serves the app over HTTPS.")
    add_heading(doc, "Security and Data Considerations", level=2)
    add_body(doc, "This build contains no authentication, personal data, industrial credentials, or persistent production data. Camera permission is requested by the browser only when the AR route opens. A future production system would require access control, encrypted data transport, audit logging, retention rules, and integration-specific threat modelling.")

    add_break(doc)

    add_heading(doc, "Testing and Verification")
    add_body(doc, "The following checks were used to verify the deployed prototype. These checks validate build output, route availability, and asset availability. They do not certify physical tracking quality across every phone model, lighting condition, print quality, or browser implementation.")
    add_table(doc,
              ["Check", "Result", "Evidence"],
              [
                  ["Production build", "Passed", "Next.js production build completed successfully."],
                  ["Fleet and AR routes", "Passed", "The fleet page, /marker, each individual marker page, and AR route responded successfully."],
                  ["Marker assets", "Passed", "All eight SVG markers and eight pattern files returned successfully."],
                  ["Marker uniqueness", "Passed", "Each generated pattern file has a distinct content hash and 192 non-empty lines."],
                  ["Responsive gallery", "Passed", "The deployed marker library displayed all eight named targets in the browser."],
                  ["Physical camera tracking", "Device dependent", "Requires test on a supported mobile browser with camera permission and a visible marker."],
              ], [1.65, 1.2, 3.8])
    add_caption(doc, "Table 4. Verification boundary for the current prototype.")
    add_heading(doc, "Acceptance Demonstration")
    for number, item in enumerate([
        "Open the marker library on a laptop or second phone and display MACHINE-03.",
        "On a mobile phone, open /ar/MACHINE-03 and allow camera access.",
        "Keep the whole marker in the camera frame until the floating dashboard appears.",
        "Confirm that the Laser Cutter values and critical state are shown.",
        "Use the dashboard controls to change view scale or orientation, then open the 14-day history chart.",
        "Repeat with another machine marker to show the one-to-one route and target mapping.",
    ], 1):
        add_number(doc, item, number)

    add_break(doc)

    add_heading(doc, "Limitations")
    for item in [
        "The telemetry is generated for demonstration and is not real sensor data.",
        "The failure-risk value is deterministic and not a trained or calibrated ML model.",
        "Pattern tracking depends on lighting, focus, distance, marker contrast, screen brightness, and device/browser support.",
        "The dashboard is marker-relative, not a persistent world-scale spatial anchor.",
        "The application has no user login, database, real maintenance workflow, or production control capability.",
    ]:
        add_bullet(doc, item)
    add_heading(doc, "Future Enhancements")
    for item in [
        "Replace the static JSON source with an authenticated industrial telemetry service.",
        "Store time-series telemetry and maintenance records in a database.",
        "Train and validate predictive-maintenance models using labelled failure outcomes.",
        "Add role-based access control, audit logging, alert acknowledgement, and work-order integration.",
        "Evaluate device-specific tracking performance and, where suitable, add spatial anchors or native AR support.",
        "Add a controlled explanation service that summarizes risk factors from recorded machine history.",
    ]:
        add_bullet(doc, item)
    add_heading(doc, "Conclusion")
    add_body(doc, "ForgeSight demonstrates a focused factory-intelligence workflow in a mobile web application: choose a machine, recognize a unique physical target, and inspect its operational context directly in an AR view. The project delivers a public deployment, eight one-to-one marker mappings, live synthetic telemetry, visible abnormal-condition behavior, historical charting, and direct interaction with the AR dashboard. It provides a credible base for future work with real industrial data and validated analytics while accurately representing the current implementation as a prototype.")

    add_break(doc)
    add_heading(doc, "References")
    refs = [
        "[1] Next.js Documentation. App Router and route handlers. https://nextjs.org/docs. Accessed 25 September 2026.",
        "[2] Mozilla Developer Network. MediaDevices getUserMedia. https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia. Accessed 25 September 2026.",
        "[3] AR.js Documentation. Marker based augmented reality for the web. https://ar-js-org.github.io/AR.js-Docs/. Accessed 25 September 2026.",
        "[4] A-Frame Documentation. Web framework for building virtual reality experiences. https://aframe.io/docs/. Accessed 25 September 2026.",
        "[5] Recharts Documentation. Composable charting library built on React components. https://recharts.org/. Accessed 25 September 2026.",
        "[6] Vercel Documentation. Deployment platform documentation. https://vercel.com/docs. Accessed 25 September 2026.",
        "[7] ForgeSight project source. ar-factory-intel application, marker generator, routes, API handlers, and deterministic demo data. Local project evidence inspected 25 September 2026.",
    ]
    for ref in refs:
        p = doc.add_paragraph(style="Body Text")
        p.paragraph_format.left_indent = Inches(0.2)
        p.paragraph_format.first_line_indent = Inches(-0.2)
        p.paragraph_format.space_after = Pt(4)
        p.add_run(ref)
    add_heading(doc, "Appendix A Public Links", level=2)
    for label, url in [
        ("Live application", "https://ar-factory-intel.vercel.app/"),
        ("Marker library", "https://ar-factory-intel.vercel.app/marker"),
        ("Example marker", "https://ar-factory-intel.vercel.app/marker/MACHINE-01"),
        ("Example scanner", "https://ar-factory-intel.vercel.app/ar/MACHINE-01"),
    ]:
        p = doc.add_paragraph(style="Body Text")
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(f"{label}: ")
        r.bold = True
        p.add_run(url)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.core_properties.title = "ForgeSight AR Factory Intelligence Project Report"
    doc.core_properties.subject = "AR factory intelligence prototype report"
    doc.core_properties.author = "ForgeSight Project Team"
    doc.save(OUT)
    print(OUT)


if __name__ == "__main__":
    build_report()
