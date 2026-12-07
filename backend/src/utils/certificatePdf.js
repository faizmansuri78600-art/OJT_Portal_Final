// OWNER: Junaid. Generate the certificate PDF with pdfkit and save it under uploads/certificates/.
// Called by Hafsa's POST /company/certificates/:ojtId/issue
// Signature to keep: generateCertificatePdf({ certificateId, verifyCode, studentName, rollNumber,
//   companyName, startDate, endDate, approvedHours, totalMarks, issueDate }) -> returns the relative file path
async function generateCertificatePdf(data) {
  // TODO(Junaid)
  return `uploads/certificates/${data.certificateId}.pdf`;
}

module.exports = { generateCertificatePdf };
