// Shared builder for the ForgeSight synopsis and report (docx-js).
const fs = require("fs");
const path = require("path");
const d = require("docx");
const {
  AlignmentType, BorderStyle, Footer, Header, ImageRun, LevelFormat, NumberFormat, PageNumber,
  Paragraph, Table, TableCell, TableRow, TabStopType, TextRun, VerticalAlign, WidthType, ShadingType,
} = d;

const FIG = path.join(__dirname, "..", "fig");
const FONT = "Times New Roman";
const IN = 1440;
const A4 = { width: 11906, height: 16838 };

/** Inline markup: **bold**, *italic*, ^sup^, _sub_ (single words). */
function runs(text, rawBase = {}) {
  const base = Object.fromEntries(Object.entries(rawBase).filter(([, v]) => v !== undefined));
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\^[^^]+\^|~[^~]+~)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), font: FONT, ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, font: FONT, ...base }));
    else if (t.startsWith("*")) out.push(new TextRun({ text: t.slice(1, -1), italics: true, font: FONT, ...base }));
    else if (t.startsWith("^")) out.push(new TextRun({ text: t.slice(1, -1), superScript: true, font: FONT, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), subScript: true, font: FONT, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), font: FONT, ...base }));
  return out;
}

const LINE = 360; // 1.5 lines

function para(text, opts = {}) {
  const { align = AlignmentType.JUSTIFIED, size = 24, bold, italics, before = 0, after = 120, line = LINE, keepNext, pageBreakBefore, indent, caps } = opts;
  return new Paragraph({
    alignment: align,
    spacing: { before, after, line },
    keepNext,
    pageBreakBefore,
    indent,
    children: runs(caps ? text.toUpperCase() : text, { size, bold, italics }),
  });
}

const center = (text, o = {}) => para(text, { align: AlignmentType.CENTER, after: 0, line: 276, ...o });

function image(file, widthIn, opts = {}) {
  const buf = fs.readFileSync(path.join(FIG, file));
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const width = Math.round(widthIn * 96);
  const height = Math.round((width * h) / w);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: opts.before ?? 120, after: 60 },
    keepNext: opts.keepNext ?? true,
    children: [new ImageRun({ type: "png", data: buf, transformation: { width, height } })],
  });
}

const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const line1 = { style: BorderStyle.SINGLE, size: 6, color: "000000" };

function cell(text, width, o = {}) {
  const pad = o.pad ?? 50;
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: pad, bottom: pad, left: 90, right: 90 },
    borders: o.borders,
    shading: o.shade ? { type: ShadingType.CLEAR, fill: "E6E6E6", color: "auto" } : undefined,
    columnSpan: o.span,
    children: [new Paragraph({
      alignment: o.align ?? AlignmentType.LEFT,
      spacing: { before: 0, after: 0, line: o.line ?? 260 },
      children: runs(String(text), { size: o.size ?? 22, bold: o.bold }),
    })],
  });
}

/** A ruled data table; widths are relative and scaled to the text width. */
function table(headers, rows, rel, textWidth, o = {}) {
  const total = rel.reduce((a, b) => a + b, 0);
  const widths = rel.map((r) => Math.floor((r / total) * textWidth));
  widths[widths.length - 1] += textWidth - widths.reduce((a, b) => a + b, 0);
  const b = { top: line1, bottom: line1, left: line1, right: line1 };
  const aligns = o.aligns ?? [];
  return new Table({
    width: { size: textWidth, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, widths[i], { bold: true, borders: b, shade: true, align: aligns[i] })) }),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { borders: b, align: aligns[i], bold: o.boldLast && r === rows[rows.length - 1] })) })),
    ],
  });
}

/** Borderless table, used for the cover, contents and lists. */
function plainTable(rows, widths, o = {}) {
  const b = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };
  return new Table({
    width: { size: widths.reduce((a, c) => a + c, 0), type: WidthType.DXA },
    columnWidths: widths,
    alignment: o.alignment ?? AlignmentType.CENTER,
    borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
    rows: rows.map((r) => new TableRow({
      cantSplit: true,
      children: r.map((c, i) => {
        const spec = typeof c === "object" ? c : { text: c };
        return cell(spec.text, widths[i], { borders: b, bold: spec.bold ?? o.bold, align: spec.align ?? (o.aligns ? o.aligns[i] : AlignmentType.LEFT), size: spec.size ?? o.size ?? 24, line: o.line ?? 276, pad: o.pad ?? 20 });
      }),
    })),
  });
}

function numbering() {
  return {
    config: [
      { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } }, run: { font: FONT } } }] },
      ...Array.from({ length: 40 }, (_, k) => ({ reference: `num${k}`, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }] })),
    ],
  };
}

let numCounter = 0;
function bullets(items, o = {}) {
  return items.map((t) => new Paragraph({ numbering: { reference: "bul", level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { before: 0, after: 60, line: o.line ?? LINE }, children: runs(t, { size: o.size ?? 24 }) }));
}
function numbered(items, o = {}) {
  const ref = `num${numCounter++}`;
  return items.map((t) => new Paragraph({ numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { before: 0, after: 60, line: o.line ?? LINE }, children: runs(t, { size: o.size ?? 24 }) }));
}

/** Centred equation with its number at the right margin. */
function equation(text, number, textWidth) {
  return new Paragraph({
    tabStops: [{ type: TabStopType.CENTER, position: Math.round(textWidth / 2) }, { type: TabStopType.RIGHT, position: textWidth }],
    spacing: { before: 60, after: 120, line: LINE },
    children: [new TextRun({ text: "\t", font: FONT }), ...runs(text, { size: 24, italics: false }), new TextRun({ text: `\t(${number})`, font: FONT, size: 24 })],
  });
}

function headerFooter(headerText, footerText, opts = {}) {
  const small = { font: FONT, size: 20 };
  const header = headerText
    ? new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000", space: 4 } }, children: [new TextRun({ text: headerText, ...small })] })] })
    : undefined;
  const footerChildren = [];
  if (footerText) footerChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, border: { top: { style: BorderStyle.SINGLE, size: 4, color: "000000", space: 4 } }, children: [new TextRun({ text: footerText, ...small })] }));
  footerChildren.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], ...small })] }));
  return { headers: header ? { default: header } : undefined, footers: { default: new Footer({ children: footerChildren }) } };
}

module.exports = { d, runs, para, center, image, table, plainTable, bullets, numbered, equation, headerFooter, numbering, FONT, IN, A4, LINE, noBorder };
