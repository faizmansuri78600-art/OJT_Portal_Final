// Generates the certificate PDF with pdfkit and saves it under uploads/certificates/.
// Called by POST /company/certificates/:ojtId/issue
// Signature to keep: generateCertificatePdf({ certificateId, verifyCode, studentName, rollNumber,
//   companyName, startDate, endDate, approvedHours, totalMarks, issueDate }) -> returns the relative file path
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

async function generateCertificatePdf(data) {
  if (!/^[A-Za-z0-9-]+$/.test(String(data.certificateId))) throw new Error("Invalid certificate id");
  const dir = path.join("uploads", "certificates");
  fs.mkdirSync(dir, { recursive: true });
  const relPath = `uploads/certificates/${data.certificateId}.pdf`;

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 50 });
    const out = fs.createWriteStream(relPath);
    out.on("finish", resolve);
    out.on("error", reject);
    doc.on("error", reject);
    doc.pipe(out);

    const w = doc.page.width;
    doc.rect(25, 25, w - 50, doc.page.height - 50).lineWidth(2).stroke("#1e3a5f");
    doc.fontSize(30).fillColor("#1e3a5f").text("Certificate of Completion", 0, 90, { align: "center" });
    doc.fontSize(13).fillColor("#333").text("AISC On-the-Job Training Programme", 0, 135, { align: "center" });
    doc.fontSize(14).text("This is to certify that", 0, 185, { align: "center" });
    doc.fontSize(26).fillColor("#000").text(String(data.studentName || ""), 0, 212, { align: "center" });
    doc.fontSize(12).fillColor("#333").text(`Roll number: ${data.rollNumber || "-"}`, 0, 252, { align: "center" });
    doc.fontSize(14).text(
      `has successfully completed on-the-job training at ${data.companyName || ""}` +
        ` from ${data.startDate || "-"} to ${data.endDate || "-"}.`,
      90, 290, { align: "center", width: w - 180 }
    );
    doc.fontSize(12).text(
      `Approved hours: ${data.approvedHours ?? "-"}    Total marks: ${data.totalMarks ?? "-"}`,
      0, 345, { align: "center" }
    );
    doc.fontSize(10).fillColor("#555");
    doc.text(`Certificate ID: ${data.certificateId}`, 60, 470);
    doc.text(`Verification code: ${data.verifyCode}`, 60, 485);
    doc.text(`Issue date: ${data.issueDate}`, 60, 500);
    doc.end();
  });
  return relPath;
}

module.exports = { generateCertificatePdf };
