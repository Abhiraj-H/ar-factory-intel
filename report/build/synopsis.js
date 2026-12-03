// Builds ForgeSight_Synopsis.docx in the PCCoE MDM synopsis format (A.Y. 2026-27).
const fs = require("fs");
const path = require("path");
const L = require("./lib.js");
const { d, para, center, image, table, plainTable, bullets, numbered, FONT, IN, A4, numbering } = L;
const { AlignmentType, Document, Packer, Paragraph, TextRun, Footer, PageNumber } = d;

const TITLE = "ForgeSight: A Browser-Based Augmented Reality Digital Twin for Factory Machine Monitoring and Guided Maintenance";
const margin = { left: 1.25 * IN, right: 1 * IN, top: 1 * IN, bottom: 1 * IN, footer: 0.5 * IN };
const TW = A4.width - margin.left - margin.right;
const team = [["Abhiraj Hiwale", "123B1C001"], ["Gargee Wagh", "123B1C005"], ["Aaryan Zapate", "123B1C006"], ["Diya Kote", "123B1C057"]];

const c = (t, size = 24, bold = false, after = 0) => center(t, { size, bold, after, line: 276 });
const H = (t) => para(t, { align: AlignmentType.LEFT, bold: true, before: 240, after: 80, keepNext: true });
const P = (t) => para(t);
let tabN = 0, figN = 0;
const T = (caption, headers, rows, rel) => [para(`Table ${++tabN}: ${caption}`, { align: AlignmentType.CENTER, before: 120, after: 80, line: 276, keepNext: true }), table(headers, rows, rel, TW), new Paragraph({ spacing: { after: 120 }, children: [] })];
const F = (file, w, caption) => [image(file, w), para(`Fig. ${++figN}: ${caption}`, { align: AlignmentType.CENTER, before: 40, after: 200, line: 276 })];

const titlePage = [
  c("Pimpri Chinchwad Education Trust’s", 24, true),
  c("Pimpri Chinchwad College of Engineering (PCCoE)", 28, true),
  c("Sector No. 26, Pradhikaran Nigdi, Pune – 411 044", 22),
  c("An Autonomous Institute", 22),
  c("Affiliated to Savitribai Phule Pune University (SPPU)", 22, false, 120),
  image("logo.png", 1.3, { before: 60, keepNext: false }),
  c("DEPARTMENT OF INFORMATION TECHNOLOGY", 26, true, 160),
  c("MDM 16: Designing with Augmented and Virtual Reality (AR/VR)", 24, true, 120),
  c("A.Y. 2026-27", 24, true, 360),
  c("A Synopsis", 26, true, 60),
  c("On", 24, false, 160),
  center(TITLE, { size: 28, bold: true, after: 200, line: 300 }),
  c("By", 24, false, 80),
  c("Project ID: G6", 24, true, 120),
  plainTable(team.map(([n, p]) => [{ text: n, bold: true }, { text: p, bold: true }]), [3000, 2000], { size: 24, line: 276 }),
  c("", 24, false, 120),
  c("B.Tech (Computer Science and Engineering – Artificial Intelligence and Machine Learning)", 22, true, 700),
  plainTable([
    [{ text: "Dr. Mukta Jamage", bold: true, align: AlignmentType.LEFT }, { text: "Dr. Jayashree Katti", bold: true, align: AlignmentType.RIGHT }],
    [{ text: "Project Guide", align: AlignmentType.LEFT }, { text: "Head of Department", align: AlignmentType.RIGHT }],
  ], [4300, 4300], { size: 24, line: 276 }),
];

const details = [
  new Paragraph({ spacing: { before: 0, after: 160 }, children: [new TextRun({ text: "Project Details:", bold: true, size: 28, font: FONT })] }),
  ...bullets([
    `**Project Title:** ${TITLE}`,
    "**Project Domain:** Augmented Reality, Digital Twins, Industry 4.0 (industrial condition monitoring and maintenance)",
    "**Project Type:** Product / Application",
    "**Sponsored Category:** Self",
    "**SDG Number & Goal:** SDG 9 – Industry, Innovation and Infrastructure; SDG 8 – Decent Work and Economic Growth; SDG 12 – Responsible Consumption and Production",
    "**Guide Name:** Dr. Mukta Jamage",
    "**Industry Guide (If Any):** Not applicable",
    "**Organization Name (If Sponsored):** Not applicable",
  ]),
];

const sections = [
  H("1. Title of the Project"),
  P(`**${TITLE}**`),
  H("2. Introduction"),
  P("Unplanned machine downtime is one of the largest losses a manufacturing plant can control. When a machine overheats, vibrates or jams, the person standing in front of it usually cannot see its temperature trend, its alarms or the right repair procedure; that information sits on a control-room screen, in a maintenance log or in a paper manual. Augmented reality (AR) can place that information on the machine itself, and a digital twin, a virtual counterpart kept in step with the machine's state, can supply it."),
  P("ForgeSight is a browser-based AR digital twin of a factory floor. A technician points an ordinary phone at a printed asset tag, and an animated 3D twin of that machine appears on the tag, showing its live state through an andon stack light, heat glow, smoke and vibration, and guiding a repair step by step on the machine's own parts. The same plant is shown on a plant board for a laptop or projector, on a 3D twin page and through a REST API. Two of its ten machines replay real sensor recordings from public datasets, and the rest are calibrated from the same data."),
  ...F("ar_scan.png", 3.6, "ForgeSight AR scanner tracking a printed asset tag: the Press Brake twin stands on the tag with its live readings"),
  H("3. Background / Problem Context"),
  P("Industrial AR has been studied for maintenance for more than two decades, and AR-guided maintenance has been shown to shorten task time and reduce errors compared with paper manuals [1], [2]. Digital twins are a core idea of Industry 4.0 [3], [4]. Yet most industrial AR stays in pilot projects. Head-mounted displays are expensive. Native AR apps must be installed and updated on every phone. The WebXR standard is not available in iPhone Safari. Digital-twin platforms assume live connections to PLCs, historians and cloud databases. These dependencies make AR hard to try, to teach with and to demonstrate."),
  P("Marker-based Web AR offers another route: AR.js runs the ARToolKit tracker [5] in the browser and needs only camera access, so it works on Android and iOS without installation [6]. Public condition-monitoring datasets, such as the UCI hydraulic test rig [7] and the MetroPT-3 metro air compressor [8], make it possible to drive twins with real machine behaviour without access to a plant."),
  ...T("Existing approaches to machine inspection", ["Approach", "Hardware", "Install", "Live state", "Guided repair", "Cost"], [
    ["Paper manuals and logs", "None", "No", "No", "Text only", "Low"],
    ["SCADA / HMI screens", "Control-room PC", "Yes", "Yes", "No", "High"],
    ["Head-mounted AR", "AR headset", "Yes", "Varies", "Yes", "High"],
    ["Native mobile AR app", "Phone or tablet", "Yes", "Varies", "Yes", "Medium"],
    ["ForgeSight (proposed)", "Any phone or laptop", "No", "Simulated + recorded", "Yes, on the twin", "Low"],
  ], [2.9, 2.4, 1.2, 2.2, 2.2, 1.5]),
  H("4. Problem Statement"),
  P("To design and build an install-free, cross-platform AR digital twin of a factory floor that runs in a phone's web browser, places a live 3D twin of a machine on a printed tag, shows the same plant state on every device without a backend database, drives machine readings from real sensor data, and guides a technician through a repair on the twin itself."),
  H("5. Need and Significance for the Project"),
  ...bullets([
    "**Access:** any phone or laptop with a browser can be used; no headset, app store, account or licence is needed, which suits small plants, colleges and training labs.",
    "**One shared truth:** every phone, laptop and the API agree on every number, so a supervisor, a technician and a projector in the same room see the same alarm at the same moment.",
    "**Faster, safer maintenance:** the twin shows what is wrong and where, and each repair begins with lockout and ends with restart, following lockout/tagout practice.",
    "**Realistic behaviour:** replaying real recordings, including real failures, makes alarms and trips believable for training and demonstration.",
    "**Sustainability:** condition monitoring helps service machines before they fail, reducing downtime, scrap and wasted energy (SDGs 8, 9 and 12).",
  ]),
  H("6. Aim & Objectives"),
  P("**Aim:** to build an install-free AR digital twin of a factory floor that lets a user inspect a machine's condition and follow a guided repair on the machine itself."),
  P("**Objectives:**"),
  ...numbered([
    "To place an animated 3D twin of each machine on a printed asset tag using marker-based AR in the mobile browser.",
    "To simulate a three-line plant deterministically, so all devices show the same state without a backend database.",
    "To drive machine readings from real sensor data: replay two public recordings and calibrate the simulated machines from them.",
    "To encode machine state in the twin through industrial conventions: stack light, heat glow, smoke, vibration and lockout tags.",
    "To provide guided repair procedures anchored to named parts of the twin.",
    "To verify the system with automated tests and evaluate replay cost, plant behaviour, alarm lead time and tag robustness.",
  ]),
  H("7. Scope of the Project"),
  P("**In scope:** a plant of ten machines (nine on three production lines and one air-compressor utility); marker-based AR on phones; a plant board, 3D twin pages, printable asset tags and a REST API; temperature and vibration (or motor-current) monitoring with alarms, trips, OEE and a failure-risk index; fault injection, speed changes and guided repair; two machines replaying real recordings from the UCI hydraulic rig and MetroPT-3."),
  P("**Out of scope:** connection to live PLCs or sensors, a trained prognostic model, multi-user synchronisation of interventions, head-mounted displays and a formal user study. These are listed as future work."),
  ...T("Plant modelled in ForgeSight (* replays real recorded data)", ["Line", "Machines (upstream → downstream)"], [
    ["A – Sheet metal", "Laser Cutter → Press Brake* → Hydraulic Press → CNC Mill"],
    ["B – Moulding & assembly", "Injection Molder → Assembly Robot → Packaging Cell"],
    ["C – Turning & welding", "Lathe Station → Welding Robot"],
    ["Utilities", "Air Compressor* (serves every line)"],
  ], [2.6, 7]),
  H("8. Technologies and Tools to be Used"),
  ...T("Technologies and tools", ["Area", "Technology / tool"], [
    ["Web application", "Next.js 14, React 18, TypeScript"],
    ["3D and AR", "three.js, A-Frame 1.6.0, AR.js 3.4.7 (ARToolKit compiled to WebAssembly)"],
    ["Charts and UI", "Recharts, lucide-react, qrcode"],
    ["Real-data pipeline", "Python 3, NumPy, pandas; UCI Machine Learning Repository datasets"],
    ["Testing and quality", "Node.js test runner, ESLint, TypeScript compiler checks"],
    ["Deployment", "Vercel (HTTPS, required for camera access)"],
    ["Hardware", "Smartphones with a rear camera; laptops or a projector; printed tags"],
  ], [2.4, 7]),
  ...F("diag_arch.png", 5.2, "Proposed architecture of ForgeSight"),
  P("The real machine data come from two public datasets on the UCI Machine Learning Repository, both licensed CC BY 4.0 (Table 4). A Python script converts them into compact modules that ship with the application (Fig. 3), so the phone never downloads the raw data."),
  ...T("Real machine data used", ["", "UCI hydraulic test rig [7]", "UCI MetroPT-3 [8]"], [
    ["Source", "ZeMA gGmbH test rig, Germany", "Porto metro train air compressor, Portugal"],
    ["Signals", "Oil temperature, vibration (1 Hz), 2,205 cycles of 60 s", "Oil temperature, motor current; 1.5 million rows, Feb–Sep 2020"],
    ["Failure replayed", "Cooler at 3% efficiency", "Air leak logged on 15 July 2020"],
    ["Twin", "Press Brake", "Air Compressor"],
  ], [1.6, 4, 4]),
  ...F("diag_pipe.png", 5.2, "Real-data pipeline from the public datasets to the simulation"),
  H("9. Functional and Non-Functional Requirements"),
  P("**Functional requirements:**"),
  ...bullets([
    "Detect a printed asset tag in the phone camera and place the matching machine twin on it; one extra tag shows the whole plant.",
    "Show each machine's state, readings, OEE and failure risk on the twin, the plate and the board.",
    "Show plant OEE, output against target, active alarms and the shift event log.",
    "Let the user inject a fault, jam a machine or change its speed, and see the twin react.",
    "Guide a repair in steps, highlighting the part to check on the twin.",
    "Replay real recordings on the recorded machines, including their recorded failures.",
    "Expose plant and machine state as JSON through a REST API.",
  ]),
  P("**Non-functional requirements:**"),
  ...bullets([
    "**Portability:** runs in Android and iOS browsers and on laptops, with no installation.",
    "**Consistency:** every device shows the same plant state at the same moment.",
    "**Performance:** a cold start reconstructs a full eight-hour shift in well under one second.",
    "**Reliability:** a single misread tag cell must never show the wrong machine.",
    "**Simplicity:** no database, account, API key or environment variables.",
    "**Usability:** readings, alarms and repair steps readable at a glance on a phone.",
  ]),
  H("10. Expected Outcomes"),
  ...bullets([
    "A working web application deployed over HTTPS that places live 3D twins of ten machines on printed tags in a phone's browser.",
    "A deterministic plant simulation that keeps all devices in agreement, with a full-shift replay in about 0.1 s.",
    "Two machines driven by real recorded data, including real recorded failures, and eight machines calibrated from real data and ISO 10816-3 vibration limits.",
    "Guided repair procedures shown on the twin, following lockout/tagout practice.",
    "An automated test suite and a quantitative evaluation of replay cost, plant behaviour, alarm lead time and tag robustness.",
    "A research paper describing the system, submitted to an IEEE conference.",
  ]),
  H("11. Conclusion"),
  P("ForgeSight aims to show that an AR digital twin of a factory can run entirely in a phone's web browser, with no app, headset or backend database. Deterministic replay keeps every screen in agreement, real recordings make the twins behave like real machines, and guided repair puts each maintenance step on the part it concerns. The project brings AR-assisted condition monitoring within reach of small plants, colleges and training labs, and provides a base for live sensor feeds and learned failure prediction in future work."),
  H("12. References"),
  ...[
    "S. Henderson and S. Feiner, \"Exploring the benefits of augmented reality documentation for maintenance and repair,\" *IEEE Trans. Vis. Comput. Graphics*, vol. 17, no. 10, pp. 1355–1368, Oct. 2011.",
    "R. Palmarini, J. A. Erkoyuncu, R. Roy, and H. Torabmostaedi, \"A systematic review of augmented reality applications in maintenance,\" *Robot. Comput.-Integr. Manuf.*, vol. 49, pp. 215–228, Feb. 2018.",
    "W. Kritzinger, M. Karner, G. Traar, J. Henjes, and W. Sihn, \"Digital twin in manufacturing: A categorical literature review and classification,\" *IFAC-PapersOnLine*, vol. 51, no. 11, pp. 1016–1022, 2018.",
    "F. Tao, H. Zhang, A. Liu, and A. Y. C. Nee, \"Digital twin in industry: State-of-the-art,\" *IEEE Trans. Ind. Informat.*, vol. 15, no. 4, pp. 2405–2415, Apr. 2019.",
    "H. Kato and M. Billinghurst, \"Marker tracking and HMD calibration for a video-based augmented reality conferencing system,\" in *Proc. 2nd IEEE ACM Int. Workshop Augmented Reality (IWAR)*, 1999, pp. 85–94.",
    "X. Qiao, P. Ren, S. Dustdar, L. Liu, H. Ma, and J. Chen, \"Web AR: A promising future for mobile augmented reality—State of the art, challenges, and insights,\" *Proc. IEEE*, vol. 107, no. 4, pp. 651–666, Apr. 2019.",
    "N. Helwig, E. Pignanelli, and A. Schütze, \"Condition monitoring of a complex hydraulic system using multivariate statistics,\" in *Proc. IEEE Int. Instrum. Meas. Technol. Conf. (I2MTC)*, 2015, pp. 210–215. Dataset: UCI Machine Learning Repository, https://archive.ics.uci.edu/dataset/447",
    "B. Veloso, R. P. Ribeiro, J. Gama, and P. M. Pereira, \"The MetroPT dataset for predictive maintenance,\" *Scientific Data*, vol. 9, art. 764, 2022. Dataset: UCI Machine Learning Repository, https://archive.ics.uci.edu/dataset/791",
    "AR.js Org, \"AR.js: Augmented reality on the web,\" version 3.4.7. [Online]. Available: https://github.com/AR-js-org/AR.js",
    "*Mechanical Vibration — Evaluation of Machine Vibration by Measurements on Non-Rotating Parts — Part 3*, ISO 10816-3:2009, 2009.",
  ].map((r, i) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 300 }, indent: { left: 560, hanging: 560 }, tabStops: [{ type: d.TabStopType.LEFT, position: 560 }], children: L.runs(`[${i + 1}]\t${r}`, { size: 24 }) })),
];

const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 22 })] })] });
const doc = new Document({
  creator: "G6", title: `${TITLE} – Synopsis`,
  styles: { default: { document: { run: { font: FONT, size: 24 } } } },
  numbering: numbering(),
  sections: [
    { properties: { page: { size: A4, margin } }, headers: { default: new d.Header({ children: [new Paragraph({ children: [] })] }) }, footers: { default: new Footer({ children: [new Paragraph({ children: [] })] }) }, children: titlePage },
    { properties: { page: { size: A4, margin, pageNumbers: { start: 2 } } }, footers: { default: footer }, children: [...details, ...sections] },
  ],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(path.join(__dirname, "ForgeSight_Synopsis.docx"), b); console.log("synopsis written"); });
