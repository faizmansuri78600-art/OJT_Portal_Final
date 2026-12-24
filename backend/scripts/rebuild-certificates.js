// Recreates certificate PDF files. Only READS the database.
//   node scripts/rebuild-certificates.js            -> only missing files
//   node scripts/rebuild-certificates.js CERT-0001  -> recreate this one in the current design
require("dotenv").config();
const fs = require("fs");
const mongoose = require("mongoose");
const M = require("../src/models");
const { generateCertificatePdf } = require("../src/utils/certificatePdf");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const only = process.argv[2];
  for (const cert of await M.Certificate.find(only ? { _id: only } : {}).lean()) {
    if (!only && cert.certificateUrl && fs.existsSync(cert.certificateUrl)) continue;
    const ojt = await M.AssignedOJT.findById(cert.assignedOjtId).lean();
    if (!ojt) continue;
    const [student, company, application, evaluation, hours] = await Promise.all([
      M.Student.findById(ojt.studentId).lean(),
      M.Company.findById(ojt.companyId).lean(),
      M.Application.findById(ojt.applicationId).lean(),
      M.Evaluation.findOne({ assignedOjtId: ojt._id }).lean(),
      M.Attendance.find({ assignedOjtId: ojt._id, approvalStatus: "Approved" }).lean(),
    ]);
    const opportunity = application && (await M.OJTOpportunity.findById(application.opportunityId).lean());
    await generateCertificatePdf({
      certificateId: cert._id, verifyCode: cert.verifyCode, issueDate: cert.issueDate,
      studentName: student?.name, rollNumber: student?.rollNumber, companyName: company?.companyName, roleTitle: opportunity?.title,
      startDate: ojt.startDate, endDate: ojt.endDate, totalMarks: evaluation?.totalMarks,
      approvedHours: hours.reduce((sum, h) => sum + (h.hoursLogged || 0), 0),
      templatePath: company?.certificateTemplateUrl, layout: company?.certificateLayout,
    });
    console.log("created", cert._id);
  }
  await mongoose.disconnect();
})();
