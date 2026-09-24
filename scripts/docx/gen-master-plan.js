// ─────────────────────────────────────────────────────────────
// Generate: AI_Diet_Architect_Handover_Master_Plan.docx
// Structure: [cover R1] + [front matter: TOC, roman] + [body: arabic]
// Run: node scripts/docx/gen-master-plan.js
// ─────────────────────────────────────────────────────────────
const {
  Document, Packer, Paragraph, TextRun, Footer, PageNumber, NumberFormat,
  AlignmentType, SectionType, TableOfContents, PageBreak,
} = require("docx");
const fs = require("fs");
const { PAL, buildCoverR1, F, FH } = require("./mp-helpers");
const { part1 } = require("./mp-body1");
const { part2 } = require("./mp-body2");

const OUT = "/home/z/my-project/download/AI_Diet_Architect_Handover_Master_Plan.docx";

const pgSize = { width: 11906, height: 16838 };
const pgMargin = { top: 1440, bottom: 1440, left: 1701, right: 1417 };

function pageNumFooter() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: PAL.secondary, font: F })],
    })],
  });
}
function docHeader() {
  return new Header();
}
const { Header } = require("docx");
function runningHeader() {
  return new Header({
    children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      border: { bottom: { style: "single", size: 2, color: PAL.accent, space: 4 } },
      children: [new TextRun({ text: "AI Diet Architect — Handover Master Plan", size: 16, color: PAL.secondary, font: FH })],
    })],
  });
}

// ── Cover config (Recipe R1, God-Mode palette) ──
const cover = buildCoverR1({
  title: "Handover Master Plan",
  subtitle: "AI Diet Architect — complete system, data and operations reference for the ZCode takeover, from funnel and engines to Cloudflare Workers, Supabase and Stripe go-live.",
  englishLabel: "ENGINEERING HANDOVER",
  metaLines: [
    "Version 1.0.0 — handover snapshot",
    "Date: September 7, 2026",
    "Prepared by: Super Z (product engineering)",
    "Recipient: ZCode — deployment and takeover team",
    "Scope: full source, data model, engines, APIs, runbooks, roadmap",
  ],
  footerLeft: "AI DIET ARCHITECT",
  footerRight: "CONFIDENTIAL — ENGINEERING HANDOVER",
  palette: PAL.cover,
});

// ── Front matter: TOC ──
const frontMatter = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 480, after: 360 },
    children: [new TextRun({ text: "Table of Contents", bold: true, size: 32, color: PAL.primary, font: FH })],
  }),
  new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }),
  new Paragraph({
    spacing: { before: 200 },
    children: [new TextRun({
      text: "Note: This Table of Contents is generated via field codes. To ensure page number accuracy after editing, please right-click the TOC and select \"Update Field.\"",
      italics: true, size: 18, color: "888888", font: F,
    })],
  }),
  // NOTE: no trailing PageBreak here — the body lives in its own
  // NEXT_PAGE section, so a PageBreak would create a blank page.
];

const doc = new Document({
  creator: "Super Z",
  title: "AI Diet Architect — Handover Master Plan",
  description: "Complete system and operations reference for the ZCode takeover",
  styles: {
    default: {
      document: {
        run: { font: { ascii: "Times New Roman", eastAsia: "SimSun" }, size: 24, color: PAL.body },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: {
        run: { font: { ascii: "Arial", eastAsia: "SimHei" }, size: 32, bold: true, color: PAL.primary },
        paragraph: { spacing: { before: 400, after: 160, line: 312 }, outlineLevel: 0 },
      },
      heading2: {
        run: { font: { ascii: "Arial", eastAsia: "SimHei" }, size: 26, bold: true, color: PAL.primary },
        paragraph: { spacing: { before: 280, after: 120, line: 312 }, outlineLevel: 1 },
      },
    },
  },
  sections: [
    { // Section 1: Cover — no page numbers, no footer
      properties: { page: { size: pgSize, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
      children: cover,
    },
    { // Section 2: Front matter (TOC) — Roman numerals
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } },
      },
      footers: { default: pageNumFooter() },
      children: frontMatter,
    },
    { // Section 3: Body — Arabic, restart at 1
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
      },
      headers: { default: runningHeader() },
      footers: { default: pageNumFooter() },
      children: [...part1(), ...part2()],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log("written:", OUT, buf.length, "bytes");
});
