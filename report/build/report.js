// Builds ForgeSight_Project_Report.docx. Page numbers for the contents and lists come from
// pages.json, written by locate.py after the PDF export, so run build → export → locate → build.
const fs = require("fs");
const path = require("path");
const L = require("./lib.js");
const { d, para, center, image, table, plainTable, bullets, numbered, equation, headerFooter, numbering, FONT, IN, A4 } = L;
const { AlignmentType, Document, Packer, Paragraph, TextRun, NumberFormat, PageBreak, Header, Footer } = d;
const rawBody = require("./content_report.js");
const rawRefs = require("./refs.js");

// Renumber citations in order of first appearance and keep only cited references.
const expand = (t) => t.replace(/\[(\d+)\]–\[(\d+)\]/g, (_, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `[${+a + i}]`).join(", "));
const order = [];
JSON.stringify(rawBody, (k, v) => { if (typeof v === "string") for (const m of expand(v).matchAll(/\[(\d+)\]/g)) if (!order.includes(+m[1])) order.push(+m[1]); return v; });
const remap = new Map(order.map((n, i) => [n, i + 1]));
const compress = (t) => t.replace(/\[(\d+)\](?:, \[(\d+)\])+/g, (match) => {
  const nums = [...match.matchAll(/\[(\d+)\]/g)].map((m) => +m[1]).sort((a, b) => a - b);
  const parts = []; let i = 0;
  while (i < nums.length) { let j = i; while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++; parts.push(j - i >= 2 ? `[${nums[i]}]–[${nums[j]}]` : nums.slice(i, j + 1).map((n) => `[${n}]`).join(", ")); i = j + 1; }
  return parts.join(", ");
});
const fix = (v) => typeof v === "string" ? compress(expand(v).replace(/\[(\d+)\]/g, (_, n) => `[${remap.get(+n)}]`)) : Array.isArray(v) ? v.map(fix) : v;
const body = rawBody.map(fix);
const refs = order.map((n) => rawRefs[n - 1]);
console.log("cited", order.length, "of", rawRefs.length, "uncited:", rawRefs.map((_, i) => i + 1).filter((n) => !remap.has(n)).join(","));

const TITLE = "ForgeSight: A Browser-Based Augmented Reality Digital Twin for Factory Machine Monitoring and Guided Maintenance";
const HEADER = TITLE.toUpperCase();
const FOOTER = "Pimpri Chinchwad College of Engineering - INFORMATION TECHNOLOGY – 2026-27";
const team = [["ABHIRAJ HIWALE", "123B1C001"], ["GARGEE WAGH", "123B1C005"], ["AARYAN ZAPATE", "123B1C006"], ["DIYA KOTE", "123B1C057"]];
const margin = { left: 1.25 * IN, right: 1 * IN, top: 1 * IN, bottom: 1 * IN, header: 0.5 * IN, footer: 0.45 * IN };
const TW = A4.width - margin.left - margin.right;
// PRINT=1 builds the back-to-back printing copy (blank pages so chapters start on front sides).
const PRINT = process.env.PRINT === "1";
const SUFFIX = PRINT ? "-print" : "";
const pagesFile = path.join(__dirname, `pages${SUFFIX}.json`);
const pages = fs.existsSync(pagesFile) ? JSON.parse(fs.readFileSync(pagesFile, "utf8")) : {};
const pg = (key) => (pages[key] !== undefined ? String(pages[key]) : "");

// ---------- body ----------
let ch = 0, sec = 0, sub = 0, fig = 0, tab = 0, eq = 0;
const toc = [], lof = [], lot = [];
const out = [];
// Back-to-back printing: chapters listed in blanks.json get a blank page before them so they
// start on a front (odd) side.
const blanksFile = path.join(__dirname, "blanks.json");
const blanks = PRINT && fs.existsSync(blanksFile) ? JSON.parse(fs.readFileSync(blanksFile, "utf8")) : [];
const blankPage = () => !PRINT ? [] : new Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 0 }, children: [] });
const chapterTitle = (n, title) => [
  ...(blanks.includes(n) ? [blankPage()] : []).flat(),
  new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { before: 0, after: 120 }, keepNext: true, children: [new TextRun({ text: `CHAPTER ${n}`, bold: true, size: 32, font: FONT })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, keepNext: true, children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 32, font: FONT })] }),
];
for (const block of body) {
  const [type, ...a] = block;
  if (type === "ch") {
    ch++; sec = 0; fig = 0; tab = 0; eq = 0;
    toc.push({ key: `ch:${ch}`, chapter: String(ch), title: a[0].toUpperCase(), bold: true });
    out.push(...chapterTitle(ch, a[0]));
  } else if (type === "h2") {
    sec++; sub = 0;
    const num = `${ch}.${sec}`;
    toc.push({ key: `sec:${num}`, num, title: a[0] });
    out.push(para(`${num} ${a[0].toUpperCase()}`, { align: AlignmentType.LEFT, bold: true, before: 240, after: 120, keepNext: true }));
  } else if (type === "h3") {
    sub++;
    out.push(para(`${ch}.${sec}.${sub} ${a[0]}`, { align: AlignmentType.LEFT, bold: true, before: 120, after: 60, keepNext: true }));
  } else if (type === "p") out.push(para(a[0]));
  else if (type === "bul") out.push(...bullets(a[0]));
  else if (type === "num") out.push(...numbered(a[0]));
  else if (type === "eq") { eq++; out.push(equation(a[0], `${ch}.${eq}`, TW)); }
  else if (type === "fig") {
    fig++;
    const [file, w, caption] = a;
    const num = `${ch}.${fig}`;
    lof.push({ key: `fig:${num}`, num, title: caption });
    out.push(image(file, w));
    out.push(para(`Fig. ${num}: ${caption}`, { align: AlignmentType.CENTER, before: 60, after: 240, line: 276 }));
  } else if (type === "tab") {
    tab++;
    const [caption, headers, rows, rel, opts] = a;
    const num = `${ch}.${tab}`;
    lot.push({ key: `tab:${num}`, num, title: caption });
    out.push(para(`Table ${num}: ${caption}`, { align: AlignmentType.CENTER, before: 200, after: 100, line: 276, keepNext: true }));
    out.push(table(headers, rows, rel, TW, opts ?? {}));
    out.push(new Paragraph({ spacing: { before: 0, after: 120 }, children: [] }));
  }
}

// References (chapter 9) and appendices (chapter 10)
ch++;
toc.push({ key: `ch:${ch}`, chapter: String(ch), title: "REFERENCES", bold: true });
out.push(...chapterTitle(ch, "References"));
refs.forEach((r, i) => out.push(new Paragraph({
  alignment: AlignmentType.JUSTIFIED, spacing: { before: 0, after: 100, line: 300 }, indent: { left: 560, hanging: 560 },
  children: L.runs(`[${i + 1}]\t${r}`, { size: 22 }), tabStops: [{ type: d.TabStopType.LEFT, position: 560 }],
})));
ch++;
toc.push({ key: `ch:${ch}`, chapter: String(ch), title: "APPENDIX", bold: true });
out.push(...chapterTitle(ch, "Appendix"));
const appendix = (letter, title, paras) => {
  toc.push({ key: `app:${letter}`, num: letter, title });
  out.push(para(`APPENDIX ${letter}: ${title.toUpperCase()}`, { align: AlignmentType.LEFT, bold: true, before: 240, after: 120, keepNext: true }));
  paras.forEach((p) => out.push(para(p)));
};
appendix("A", "Plagiarism Report", ["The plagiarism report generated by the institute's plagiarism-checking software for this project report is attached on the following page."]);
appendix("B", "Publications", [
  "The work described in this report has been written up as a research paper and submitted to an IEEE conference:",
  "A. Hiwale, G. Wagh, A. Zapate, D. Kote and M. Jamage, \"ForgeSight: Augmented Reality Digital Twins for Factory Machine Inspection Using Deterministic Replay Simulation,\" submitted to an IEEE conference, 2026. Status: submitted, under review.",
]);
appendix("C", "Certificates / Awards for Participation", ["Certificates of participation, if any, are attached on the following pages."]);
appendix("D", "Dataset Licences and Attribution", [
  "The recorded machines use two datasets from the UCI Machine Learning Repository, both under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence, which permits reuse with attribution. The hydraulic data are by N. Helwig, E. Pignanelli and A. Schütze (ZeMA gGmbH) [30], and MetroPT-3 is by N. Davari, B. Veloso, R. P. Ribeiro, P. M. Pereira and J. Gama (INESC TEC, University of Porto) [31], [32]. Each recorded machine's plate in the application links to its dataset. The raw files are not redistributed with the application; scripts/data/download.sh fetches them from the repository.",
]);

// ---------- front matter ----------
const s = (n) => new Paragraph({ spacing: { before: 0, after: 0 }, children: [new TextRun({ text: "", size: n })] });
const c = (text, size = 24, bold = true, after = 0) => center(text, { size, bold, after, line: 260 });
const cover = [
  c("GROUP ID: G6", 24, true, 200),
  c("A PROJECT REPORT ON", 24, true, 240),
  c("MDM-DESIGNING WITH AUGMENTED AND VIRTUAL REALITY (AR/VR)", 22, false),
  c("offered by", 22, false),
  c("INFORMATION TECHNOLOGY", 24, true, 260),
  c("FORGESIGHT: A BROWSER-BASED AUGMENTED REALITY", 30, true),
  c("DIGITAL TWIN FOR FACTORY MACHINE MONITORING", 30, true),
  c("AND GUIDED MAINTENANCE", 30, true, 260),
  c("SUBMITTED TO THE PIMPRI CHINCHWAD COLLEGE OF ENGINEERING", 22, false),
  c("AN AUTONOMOUS INSTITUTE, PUNE", 22, false),
  c("IN THE FULFILLMENT OF THE REQUIREMENTS", 22, false),
  c("FOR THE AWARD OF THE DEGREE", 22, false, 140),
  c("OF", 22, false, 140),
  c("BACHELOR OF TECHNOLOGY", 24, true),
  c("COMPUTER SCIENCE AND ENGINEERING", 28, true),
  c("(ARTIFICIAL INTELLIGENCE AND MACHINE LEARNING)", 24, true, 240),
  c("SUBMITTED BY", 24, true, 120),
  plainTable(team.map(([n, p]) => [{ text: n, bold: true }, { text: `PRN : ${p}`, bold: true }]), [3200, 2600], { size: 22, line: 260 }),
  image("logo.png", 1.25, { before: 200, keepNext: false }),
  c("DEPARTMENT OF INFORMATION TECHNOLOGY", 24, true),
  c("Pimpri Chinchwad College of Engineering, Pune", 22, true),
  c("[An Autonomous Institute Affiliated to Savitribai Phule Pune University]", 22, true, 160),
  c("A.Y. 2026-2027", 24, true),
];
const S1 = 240; // single line spacing on the certificate
const certificate = [
  ...[blankPage()].flat(),
  new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [] }),
  image("logo.png", 1.0, { before: 0 }),
  center("CERTIFICATE", { size: 32, bold: true, after: 360, line: S1 }),
  center("This is to certify that the project report entitled", { size: 24, after: 200, line: S1 }),
  center("“FORGESIGHT: A BROWSER-BASED AUGMENTED REALITY DIGITAL TWIN FOR FACTORY MACHINE MONITORING AND GUIDED MAINTENANCE”", { size: 26, bold: true, after: 240, line: S1 }),
  center("Submitted by", { size: 24, after: 160, line: S1 }),
  plainTable(team.map(([n, p]) => [{ text: n, bold: true }, { text: `PRN : ${p}`, bold: true }]), [3400, 2600], { size: 24, line: S1, pad: 40 }),
  para("is a bonafide work carried out by them under the supervision of **Dr. Mukta Jamage** and it is approved for the partial fulfillment of the requirement for the award of the **Degree of Bachelor of Technology under Multidisciplinary Minor (MDM) - Designing with Augmented and Virtual Reality (AR/VR)**, offered by the Department of Information Technology.", { before: 240, after: 1200, line: S1 }),
  // Three signatures on one line, each block centred on its own tab stop.
  ...[["Dr. Mukta Jamage", "External Examiner", "Dr. Jayashree V. Katti"], ["Internal Guide", "Date:", "Head of Department"], ["Department of Information Technology", "Place:", "Department of Information Technology"]].map((row, r) => new Paragraph({
    tabStops: [1800, Math.round(TW / 2), TW - 1800].map((position) => ({ type: d.TabStopType.CENTER, position })),
    spacing: { before: 0, after: 0, line: S1 },
    children: row.flatMap((t, i) => [new TextRun({ text: "\t", font: FONT, size: 22 }), new TextRun({ text: t, font: FONT, size: 22, bold: r === 0 && i !== 1 })]),
  })),
  ...[blankPage()].flat(),
];
const frontHead = (text) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, children: [new PageBreak(), new TextRun({ text, bold: true, size: 28, font: FONT })] });
const ack = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, children: [new TextRun({ text: "ACKNOWLEDGEMENT", bold: true, size: 28, font: FONT })] }),
  para("We express our sincere thanks to our Guide, Dr. Mukta Jamage, for constant encouragement and support throughout our project, especially for the useful suggestions given during the project, including the advice to drive our digital twins with real machine data, and for having laid down the foundation for the success of this work."),
  para("We would also like to thank our Project Coordinator, Mrs. Alpana A. Borse, for assistance, genuine support, and guidance from the early stages of the project."),
  para("We would like to express our sincere thanks to Dr. Sanjivani S. Sonar, MDS Department Head, for valuable guidance, encouragement, and support throughout the course of this project work."),
  para("We would like to thank Dr. Jayashree V. Katti, HoD IT, for unwavering support during the entire course of this project work. We are very grateful to our Honorable Director, Dr. Govind N. Kulkarni, for providing us with an environment to complete our project successfully."),
  para("We also extend our sincere thanks to all our friends, faculty members, staff members, and technicians for their valuable support and assistance during the crucial stages of completing this project, which contributed to its successful completion."),
  s(24),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [] }),
  (() => { const t = table(["Name of the Student", "Sign"], team.map(([n]) => [n, ""]), [1, 1], TW, { aligns: [AlignmentType.CENTER, AlignmentType.CENTER] }); return t; })(),
];
const listTable = (head, items) => plainTable(
  [[{ text: head, bold: true, align: AlignmentType.CENTER }, { text: "Title", bold: true }, { text: "Page No.", bold: true, align: AlignmentType.CENTER }],
    ...items.map((x) => [{ text: x.num, align: AlignmentType.CENTER }, x.title, { text: pg(x.key), align: AlignmentType.CENTER }])],
  [1100, 6200, 1200], { size: 24, line: 300 });
const lofPage = [frontHead("LIST OF FIGURES"), listTable("Fig. No.", lof)];
const lotPage = [frontHead("LIST OF TABLES"), listTable("Table No.", lot)];
const abbrev = [
  ["API", "Application Programming Interface"], ["APU", "Air Production Unit"], ["AR", "Augmented Reality"],   ["FR", "Functional Requirement"], ["HMD", "Head-Mounted Display"], ["IEEE", "Institute of Electrical and Electronics Engineers"],
  ["ISO", "International Organization for Standardization"], ["IST", "Indian Standard Time"], ["JSON", "JavaScript Object Notation"],
  ["LOTO", "Lockout/Tagout"], ["MDM", "Multidisciplinary Minor"], ["MQTT", "Message Queuing Telemetry Transport"], ["NFR", "Non-Functional Requirement"],
  ["OEE", "Overall Equipment Effectiveness"], ["OPC UA", "Open Platform Communications Unified Architecture"], ["PLC", "Programmable Logic Controller"], ["PRNG", "Pseudo-Random Number Generator"],
  ["REST", "Representational State Transfer"], ["RMS", "Root Mean Square"], ["SDG", "Sustainable Development Goal"],
  ["SVG", "Scalable Vector Graphics"], ["TPM", "Total Productive Maintenance"], ["UCI", "University of California, Irvine (Machine Learning Repository)"], ["UI", "User Interface"],
  ["VR", "Virtual Reality"], ["WIP", "Work in Progress"],
];
const loaPage = [frontHead("LIST OF ABBREVIATIONS"), plainTable([[{ text: "Abbreviation", bold: true }, { text: "Full Form", bold: true }], ...abbrev], [2000, 6500], { size: 22, line: 240 })];

// Contents (arabic page 1)
const tocRows = [
  [{ text: "ACKNOWLEDGEMENT", bold: true }, "", { text: "I", align: AlignmentType.CENTER }],
  [{ text: "LIST OF FIGURES", bold: true }, "", { text: pg("roman:lof") || "II", align: AlignmentType.CENTER }],
  [{ text: "LIST OF TABLES", bold: true }, "", { text: pg("roman:lot") || "III", align: AlignmentType.CENTER }],
  [{ text: "LIST OF ABBREVIATIONS", bold: true }, "", { text: pg("roman:loa") || "IV", align: AlignmentType.CENTER }],
  [{ text: "ABSTRACT", bold: true }, "", { text: pg("abstract"), align: AlignmentType.CENTER }],
];
const contents = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 300 }, children: [new TextRun({ text: "CONTENTS", bold: true, size: 28, font: FONT })] }),
  plainTable(tocRows.map((r) => [r[0], { text: "" }, r[2]]), [5200, 2100, 1200], { size: 24, line: 300 }),
  new Paragraph({ spacing: { before: 120, after: 0 }, children: [] }),
  plainTable([
    [{ text: "CHAPTER", bold: true, align: AlignmentType.CENTER }, { text: "", bold: true }, { text: "TITLE", bold: true }, { text: "PAGE NO.", bold: true, align: AlignmentType.CENTER }],
    ...toc.map((x) => x.chapter
      ? [{ text: x.chapter, bold: true, align: AlignmentType.CENTER }, "", { text: x.title, bold: true }, { text: pg(x.key), bold: true, align: AlignmentType.CENTER }]
      : ["", { text: x.num }, x.title, { text: pg(x.key), align: AlignmentType.CENTER }]),
  ], [1500, 700, 5100, 1200], { size: 24, line: 288 }),
];
const abstract = [
  new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { before: 0, after: 0, line: 360 }, children: [new TextRun({ text: "Abstract", bold: true, size: 24, font: FONT })] }),
  para("Factory technicians rarely see a machine's condition where they stand, and industrial augmented reality (AR) usually needs headsets, native apps or a live plant data connection. ForgeSight is a browser-based AR digital twin that runs on ordinary phones and laptops without installation. Pointing a phone at a printed asset tag places an animated 3D twin of that machine on the tag; the twin shows its state through a stack light, heat glow, smoke and vibration, and guides repairs step by step on named parts. A deterministic, seeded simulation of a ten-machine plant is replayed identically on every device, so no backend database is needed. Two machines replay real sensor recordings from public datasets, a hydraulic test rig and a metro air compressor, including their recorded failures, and the other eight are calibrated from the same data. A full eight-hour shift replays in about 0.1 s, and every single-cell tag misread is rejected."),
  para("**Keywords:** Augmented reality, digital twin, Web AR, fiducial markers, deterministic simulation, predictive maintenance, OEE, Industry 4.0.", { before: 120 }),
];

const hf = headerFooter(HEADER, FOOTER);
const doc = new Document({
  creator: "G6", title: TITLE,
  styles: { default: { document: { run: { font: FONT, size: 24 } } } },
  numbering: numbering(),
  sections: [
    { properties: { page: { size: A4, margin } }, headers: { default: new Header({ children: [new Paragraph({ children: [] })] }) }, footers: { default: new Footer({ children: [new Paragraph({ children: [] })] }) }, children: [...cover, ...certificate] },
    { properties: { page: { size: A4, margin, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } } }, ...hf, children: [...ack, ...lofPage, ...lotPage, ...loaPage] },
    { properties: { page: { size: A4, margin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } }, ...hf, children: [...contents, ...abstract, ...out] },
  ],
});
fs.writeFileSync(path.join(__dirname, `lists${SUFFIX}.json`), JSON.stringify({ toc, lof, lot }, null, 1));
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(path.join(__dirname, `ForgeSight_Project_Report${PRINT ? "_Print" : ""}.docx`), b); console.log("report written"); });
