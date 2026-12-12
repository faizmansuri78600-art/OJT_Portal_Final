const PDFDocument = require("pdfkit");

// ---------- CSV ----------

// Columns of the CSV export (one row per placement).
const CSV_COLUMNS = [
  { key: "ojtId", header: "OJT ID" },
  { key: "studentName", header: "Student" },
  { key: "rollNumber", header: "Roll Number" },
  { key: "department", header: "Department" },
  { key: "companyName", header: "Company" },
  { key: "mentorName", header: "Mentor" },
  { key: "status", header: "Status" },
  { key: "startDate", header: "Start Date" },
  { key: "endDate", header: "End Date" },
  { key: "requiredHours", header: "Required Hours" },
  { key: "approvedHours", header: "Approved Hours" },
  { key: "resultStatus", header: "Result Status" },
  { key: "totalMarks", header: "Total Marks" },
  { key: "result", header: "Result" },
  { key: "certificateId", header: "Certificate" },
];

// One CSV cell. Text that starts with = + - @ would be run as a formula by Excel, so it gets a leading '
function csvCell(value) {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
  if (/[",\r\n]/.test(text)) text = '"' + text.replace(/"/g, '""') + '"';
  return text;
}

// UTF-8 BOM first so Excel shows names correctly; CRLF line endings.
function toCsv(rows, columns = CSV_COLUMNS) {
  const lines = [columns.map((c) => csvCell(c.header)).join(",")];
  for (const row of rows) lines.push(columns.map((c) => csvCell(row[c.key])).join(","));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

// ---------- PDF ----------

const PDF_COLUMNS = [
  { header: "OJT ID", width: 48, value: (r) => r.ojtId },
  { header: "Student", width: 110, value: (r) => r.studentName },
  { header: "Roll No", width: 60, value: (r) => r.rollNumber },
  { header: "Dept", width: 52, value: (r) => r.department },
  { header: "Company", width: 112, value: (r) => r.companyName },
  { header: "Mentor", width: 96, value: (r) => r.mentorName },
  { header: "Status", width: 56, value: (r) => r.status },
  { header: "Start", width: 56, value: (r) => r.startDate },
  { header: "End", width: 56, value: (r) => r.endDate },
  { header: "Hours", width: 46, value: (r) => r.approvedHours + "/" + r.requiredHours },
  { header: "Result", width: 90, value: (r) => (r.resultStatus ? r.resultStatus + (r.totalMarks !== null ? " " + r.totalMarks + (r.result ? " " + r.result : "") : "") : "") },
];

const ROW_HEIGHT = 17;
const MARGIN = 30;

function drawHeader(doc, y) {
  let x = MARGIN;
  const total = PDF_COLUMNS.reduce((s, c) => s + c.width, 0);
  doc.save().rect(MARGIN, y - 3, total, ROW_HEIGHT).fill("#E5E7EB").restore();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#111827");
  for (const col of PDF_COLUMNS) {
    doc.text(col.header, x + 3, y, { width: col.width - 6, lineBreak: false, ellipsis: true });
    x += col.width;
  }
  return y + ROW_HEIGHT;
}

// Writes the report to any writable stream (the HTTP response, or a file in tests).
// data = { title, generatedOn, filters: "text", summary, rows }
function writePdf(stream, { title, generatedOn, filters, summary, rows }) {
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: MARGIN });
  doc.pipe(stream);

  doc.font("Helvetica-Bold").fontSize(16).fillColor("#111827").text(title);
  doc.font("Helvetica").fontSize(9).fillColor("#374151");
  doc.text("Generated on " + generatedOn + " | Filters: " + (filters || "none"));
  doc.moveDown(0.6);

  const s = summary;
  const byStatus = Object.entries(s.byStatus).map(([k, v]) => k + " " + v).join("  |  ");
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#111827").text("Summary");
  doc.font("Helvetica").fontSize(9).fillColor("#374151");
  doc.text("Total placements: " + s.totalPlacements + "   |   Approved hours: " + s.totalApprovedHours + "   |   Certificates: " + s.certificatesIssued);
  doc.text("By status: " + byStatus);
  doc.text(
    "Results finalized: " + s.results.finalized + " (pass " + s.results.passed + ", fail " + s.results.failed + ")   |   Average marks: " +
      (s.results.averageMarks === null ? "-" : s.results.averageMarks)
  );
  doc.moveDown(0.8);

  let y = doc.y;
  if (rows.length === 0) {
    doc.font("Helvetica-Oblique").fontSize(10).text("No placements match these filters.", MARGIN, y);
    doc.end();
    return;
  }

  y = drawHeader(doc, y);
  doc.font("Helvetica").fontSize(8.5).fillColor("#111827");
  rows.forEach((row, index) => {
    if (y + ROW_HEIGHT > doc.page.height - MARGIN) {
      doc.addPage();
      y = drawHeader(doc, MARGIN);
      doc.font("Helvetica").fontSize(8.5).fillColor("#111827");
    }
    if (index % 2 === 1) {
      const total = PDF_COLUMNS.reduce((sum, c) => sum + c.width, 0);
      doc.save().rect(MARGIN, y - 3, total, ROW_HEIGHT).fill("#F9FAFB").restore();
      doc.fillColor("#111827");
    }
    let x = MARGIN;
    for (const col of PDF_COLUMNS) {
      const v = col.value(row);
      doc.text(v === null || v === undefined ? "" : String(v), x + 3, y, { width: col.width - 6, lineBreak: false, ellipsis: true });
      x += col.width;
    }
    y += ROW_HEIGHT;
  });

  doc.end();
}

module.exports = { toCsv, writePdf, csvCell, CSV_COLUMNS };
