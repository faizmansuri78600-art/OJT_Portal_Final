// The college certificate design: assets/default-certificate.jpg (1536 x 1024) plus the student's details.
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");

const clean = (v) => String(v ?? "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
const longDate = (v) => {
  const d = new Date(v);
  return v && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }) : "-";
};

async function renderDefault(data) {
  const doc = await PDFDocument.create();
  const image = await doc.embedJpg(fs.readFileSync(path.join(__dirname, "../../assets/default-certificate.jpg")));
  const s = 842 / 1536; // image pixels -> PDF points
  const page = doc.addPage([842, 1024 * s]);
  page.drawImage(image, { x: 0, y: 0, width: 842, height: 1024 * s });
  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const italic = await doc.embedFont(StandardFonts.TimesRomanBoldItalic);
  const color = rgb(0.06, 0.13, 0.28);

  // x and y are pixel positions on the image (y = text baseline from the top)
  const write = (text, x, y, size, font = serif, center = true) => {
    const line = clean(text);
    let px = size;
    while (px > 12 && font.widthOfTextAtSize(line, px) > 1000) px -= 1;
    const left = center ? x - font.widthOfTextAtSize(line, px) / 2 : x;
    page.drawText(line, { x: left * s, y: (1024 - y) * s, size: px * s, font, color });
  };

  write(data.studentName, 768, 498, 74, italic);
  write(data.companyName, 768, 608, 36, bold);
  const role = data.roleTitle ? `as a ${data.roleTitle} ` : "";
  write(`${role}from ${longDate(data.startDate)} to ${longDate(data.endDate)}.`, 768, 652, 29);
  write(`Issue Date : ${longDate(data.issueDate)}`, 131, 867, 26, serif, false);
  write(`Certificate ID : ${data.certificateId}`, 131, 908, 26, serif, false);
  write(`Verification Code : ${data.verifyCode}`, 131, 945, 21, serif, false);

  const qr = await QRCode.toBuffer(`AISC OJT Certificate ${data.certificateId}\n${clean(data.studentName)}\nVerification code: ${data.verifyCode}`, { margin: 0, width: 360 });
  page.drawImage(await doc.embedPng(qr), { x: 713 * s, y: (1024 - 915) * s, width: 117 * s, height: 117 * s });
  return Buffer.from(await doc.save());
}

module.exports = { renderDefault };
