// Writes the student's details on top of the certificate format uploaded by the company (PDF, PNG or JPG).
const fs = require("fs");
const path = require("path");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");

// Positions are "% from the top of the page".
const DEFAULT_LAYOUT = { nameY: 45, detailsY: 57, footerY: 90, color: "#111111" };

async function loadTemplate(templatePath) {
  const bytes = fs.readFileSync(path.resolve(templatePath));
  const ext = path.extname(templatePath).toLowerCase();
  const doc = await PDFDocument.create();
  if (ext === ".pdf") {
    const source = await PDFDocument.load(bytes);
    const [page] = await doc.copyPages(source, [0]); // first page only
    doc.addPage(page);
  } else {
    const image = ext === ".png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const { width, height } = image.scaleToFit(842, 842); // A4 long side
    doc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
  }
  return doc;
}

// The built-in PDF fonts support English/Latin letters only.
const clean = (value) => String(value ?? "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");

async function renderOnTemplate(templatePath, layout, data) {
  const doc = await loadTemplate(templatePath);
  const page = doc.getPages()[0];
  const { width, height } = page.getSize();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pos = { ...DEFAULT_LAYOUT };
  for (const [key, value] of Object.entries(layout?.toObject?.() || layout || {})) if (value != null) pos[key] = value;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(pos.color.slice(i, i + 2), 16) / 255);

  const center = (text, yPercent, size, font = regular, offset = 0) => {
    const line = clean(text);
    let fit = size;
    while (fit > 6 && font.widthOfTextAtSize(line, fit) > width * 0.85) fit -= 1;
    page.drawText(line, { x: (width - font.widthOfTextAtSize(line, fit)) / 2, y: height * (1 - yPercent / 100) - offset, size: fit, font, color: rgb(r, g, b) });
  };

  const unit = width / 842; // scale text with the page
  center(data.studentName, pos.nameY, 28 * unit, bold);
  center(`Roll number ${data.rollNumber || "-"} has completed on-the-job training at ${data.companyName || ""}`, pos.detailsY, 14 * unit);
  center(`from ${data.startDate || "-"} to ${data.endDate || "-"}  |  Approved hours: ${data.approvedHours ?? "-"}  |  Total marks: ${data.totalMarks ?? "-"}`, pos.detailsY, 12 * unit, regular, 22 * unit);
  center(`Certificate ID: ${data.certificateId}  |  Verification code: ${data.verifyCode}  |  Issue date: ${data.issueDate}`, pos.footerY, 9 * unit);
  return Buffer.from(await doc.save());
}

module.exports = { renderOnTemplate, loadTemplate, DEFAULT_LAYOUT };
