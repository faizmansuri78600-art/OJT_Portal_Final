// Student OJT report (A4 portrait) for the Faculty Mentor. Written directly to the HTTP response.
// GET /mentor/students/:ojtId/pdf
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

const LOGO = path.join(__dirname, "..", "..", "assets", "aisc-logo.png");
const M = 42;
const NAVY = "#01204E";
const BLUE = "#0B5FD0";
const ICE = "#EAF4FE";
const LINE = "#D6E8FA";
const TEXT = "#081035";
const MUTED = "#53698A";

const show = (v) => (v === null || v === undefined || v === "" ? "-" : String(v));

// "2026-09-01" or a Date -> "01 Sep 2026"
function date(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });
}

const width = (doc) => doc.page.width - M * 2;
const bottom = (doc) => doc.page.height - 56;

// Keeps one table cell shorter than a page: extra spaces and line breaks are removed, very long text is cut.
function short(value, max = 1500) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

function ensure(doc, height) {
  if (doc.y + height > bottom(doc)) {
    doc.addPage();
    doc.y = M;
  }
}

function heading(doc, title) {
  ensure(doc, 70); // keep a heading together with its first rows
  const y = doc.y + 8;
  doc.rect(M, y, width(doc), 20).fill(ICE);
  doc.rect(M, y, 4, 20).fill(BLUE);
  doc.font("Helvetica-Bold").fontSize(11).fillColor(NAVY).text(title, M + 12, y + 5.5, { lineBreak: false });
  doc.y = y + 26;
}

// Rows of equal-height cells. Text wraps, and the row grows to fit the tallest cell.
function row(doc, cells, widths, { header = false, repeat } = {}) {
  const font = (c) => (header || c.bold ? "Helvetica-Bold" : "Helvetica");
  const height = Math.max(
    ...cells.map((c, i) => doc.font(font(c)).fontSize(9).heightOfString(show(c.text), { width: widths[i] - 10 }))
  ) + 9;

  if (doc.y + height > bottom(doc)) {
    doc.addPage();
    doc.y = M;
    if (repeat) row(doc, repeat, widths, { header: true });
  }

  const y = doc.y;
  let x = M;
  if (header) doc.rect(M, y, width(doc), height).fill(ICE);
  cells.forEach((c, i) => {
    doc.font(font(c)).fontSize(9).fillColor(c.muted ? MUTED : TEXT).text(show(c.text), x + 5, y + 5, { width: widths[i] - 10 });
    x += widths[i];
  });
  doc.moveTo(M, y + height).lineTo(M + width(doc), y + height).lineWidth(0.6).stroke(LINE);
  doc.y = y + height;
}

// Label / value pairs, two pairs per line.
function fields(doc, pairs) {
  const half = width(doc) / 2;
  const widths = [95, half - 95, 95, half - 95];
  for (let i = 0; i < pairs.length; i += 2) {
    const [a, b = ["", ""]] = [pairs[i], pairs[i + 1]];
    row(doc, [
      { text: a[0], muted: true },
      { text: a[1], bold: true },
      { text: b[0] || " ", muted: true },
      { text: b[0] ? b[1] : " ", bold: true },
    ], widths);
  }
}

function table(doc, headers, rows, ratios, emptyText) {
  if (!rows.length) {
    doc.font("Helvetica-Oblique").fontSize(9).fillColor(MUTED).text(emptyText, M + 5, doc.y + 2, { width: width(doc) - 10 });
    doc.y += 4;
    return;
  }
  const widths = ratios.map((r) => r * width(doc));
  const head = headers.map((text) => ({ text }));
  ensure(doc, 40);
  row(doc, head, widths, { header: true });
  rows.forEach((cells) => row(doc, cells.map((text) => ({ text })), widths, { repeat: head }));
}

function writeStudentPdf(stream, data) {
  const { student, placement, company, supervisor, mentor, hours, attendance, diaries, finalReport, evaluation, certificate } = data;
  const doc = new PDFDocument({ size: "A4", margin: M, bufferPages: true, info: { Title: `OJT Report - ${show(student.name)}` } });
  doc.pipe(stream);

  // Header band
  doc.rect(0, 0, doc.page.width, 92).fill(NAVY);
  let textX = M;
  if (fs.existsSync(LOGO)) {
    doc.image(LOGO, M, 20, { width: 52, height: 52 });
    textX = M + 66;
  }
  doc.font("Helvetica-Bold").fontSize(17).fillColor("#FFFFFF").text("AISC On Job Training Portal", textX, 27, { lineBreak: false });
  doc.font("Helvetica").fontSize(10).fillColor("#BFD7F5").text("Student OJT Report", textX, 52, { lineBreak: false });
  doc.text(`Generated on ${date(data.generatedOn)}`, M, 52, { width: width(doc), align: "right", lineBreak: false });

  doc.font("Helvetica-Bold").fontSize(18).fillColor(TEXT).text(show(student.name), M, 108, { width: width(doc) });
  doc.font("Helvetica").fontSize(10).fillColor(MUTED)
    .text([student.rollNumber, student.department, company.companyName].filter(Boolean).join("  |  "), { width: width(doc) });

  heading(doc, "Student Information");
  fields(doc, [
    ["Name", student.name], ["Roll Number", student.rollNumber],
    ["Department", student.department], ["Year", student.year],
    ["Email", student.email], ["Phone", student.phone],
    ["CGPA", student.cgpa], ["Skills", (student.skills || []).join(", ")],
  ]);

  heading(doc, "OJT Details");
  fields(doc, [
    ["OJT ID", placement.ojtId], ["Status", placement.status],
    ["Start Date", date(placement.startDate)], ["End Date", date(placement.endDate)],
    ["Company", company.companyName], ["City", company.city],
    ["Supervisor", supervisor.name], ["Designation", supervisor.designation],
    ["Faculty Mentor", mentor.name], ["Department", mentor.department],
  ]);

  heading(doc, "Hours and Attendance");
  const percent = hours.required > 0 ? Math.min(100, Math.round((hours.approved / hours.required) * 100)) : 0;
  fields(doc, [
    ["Approved Hours", `${hours.approved} of ${hours.required}`], ["Completion", `${percent}%`],
    ["Present", attendance.present], ["Half Day", attendance.halfDay],
    ["Absent", attendance.absent], ["Pending Approval", attendance.pendingApproval],
  ]);

  heading(doc, "Weekly Diary");
  table(
    doc,
    ["Week", "Status", "Submitted On", "Work Completed", "Faculty Remarks"],
    diaries.map((w) => [
      `${w.weekNumber}`,
      w.isLate ? `${w.status} (Late)` : w.status,
      date(w.submittedOn),
      short(w.workCompleted),
      short(w.facultyRemarks, 600),
    ]),
    [0.08, 0.15, 0.14, 0.36, 0.27],
    "No diary has been submitted yet."
  );

  heading(doc, "Final Report");
  if (finalReport) {
    fields(doc, [["Status", finalReport.status], ["Submitted On", date(finalReport.submittedOn)]]);
    if (finalReport.facultyRemarks) {
      row(doc, [{ text: "Remarks", muted: true }, { text: short(finalReport.facultyRemarks) }], [95, width(doc) - 95]);
    }
  } else {
    table(doc, [], [], [], "The final report has not been submitted yet.");
  }

  ensure(doc, 200); // keep the whole marks table on one page
  heading(doc, "Evaluation");
  const e = evaluation || {};
  const companyDone = e.companyStatus === "Submitted";
  // Company marks stay hidden until the company submits them; college marks can still be a draft.
  const companyMark = (v) => (companyDone ? v : null);
  table(
    doc,
    ["Component", "Given By", "Marks", "Out Of"],
    [
      ["Hours", "Company", companyMark(e.hoursMarks), "20"],
      ["Performance", "Company", companyMark(e.performanceMarks), "20"],
      ["Punctuality", "Company", companyMark(e.punctualityMarks), "10"],
      ["Weekly diary", "College", e.weeklyReportMarks, "15"],
      ["Final report", "College", e.finalReportMarks, "20"],
      ["Viva", "College", e.vivaMarks, "15"],
    ],
    [0.4, 0.3, 0.15, 0.15]
  );
  const finalized = e.resultStatus === "Finalized";
  fields(doc, [
    ["Company Marks", companyDone ? "Submitted" : "Not submitted"],
    ["College Marks", e.collegeStatus === "Submitted" ? "Submitted" : "Draft (not final)"],
    ["Total Marks", finalized ? `${show(e.totalMarks)} / 100` : "Not finalised"],
    ["Result", finalized && data.passMark !== null ? (e.totalMarks >= data.passMark ? "Pass" : "Fail") : "-"],
  ]);

  if (certificate) {
    heading(doc, "Certificate");
    fields(doc, [["Certificate ID", certificate._id], ["Status", certificate.status], ["Issue Date", date(certificate.issueDate)]]);
  }

  // Footer with page numbers on every page
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i += 1) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0; // otherwise pdfkit adds a blank page when writing in the margin
    const y = doc.page.height - 34;
    doc.font("Helvetica").fontSize(8).fillColor(MUTED);
    doc.text("Confidential: for academic use only", M, y, { lineBreak: false });
    doc.text(`Page ${i + 1} of ${count}`, M, y, { width: width(doc), align: "right", lineBreak: false });
  }
  doc.end();
}

module.exports = { writeStudentPdf };
