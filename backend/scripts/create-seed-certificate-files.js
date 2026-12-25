const fs = require("fs");
const path = require("path");
const { generateCertificatePdf } = require("../src/utils/certificatePdf");

// Always write files relative to the backend folder.
process.chdir(path.resolve(__dirname, ".."));

const projectRoot = path.resolve(__dirname, "../..");
const seedDir = path.join(projectRoot, "database", "atlas-data");

function readSeed(fileName) {
  const filePath = path.join(seedDir, fileName);
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

async function main() {
  const certificates = readSeed("15_certificates.json");
  const placements = readSeed("10_assignedojts.json");
  const students = readSeed("07_students.json");
  const companies = readSeed("05_companies.json");
  const applications = readSeed("09_applications.json");
  const opportunities = readSeed("08_ojtopportunities.json");
  const evaluations = readSeed("14_evaluations.json");
  const attendances = readSeed("11_attendances.json");

  for (const certificate of certificates) {
    const relativePath = String(certificate.certificateUrl || "").replace(/\\/g, "/");
    const expectedPath = `uploads/certificates/${certificate._id}.pdf`;

    if (relativePath !== expectedPath) {
      throw new Error(
        `Unexpected certificate path for ${certificate._id}: ${relativePath}`
      );
    }

    const outputPath = path.resolve(process.cwd(), relativePath);
    const uploadRoot = path.resolve(process.cwd(), "uploads");

    if (!outputPath.startsWith(`${uploadRoot}${path.sep}`)) {
      throw new Error(`Certificate path is outside uploads: ${relativePath}`);
    }

    if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
      console.log(`Already exists: ${relativePath}`);
      continue;
    }

    const placement = placements.find(
      (item) => item._id === certificate.assignedOjtId
    );
    if (!placement) {
      throw new Error(`Placement not found for ${certificate._id}`);
    }

    const student = students.find((item) => item._id === placement.studentId);
    const company = companies.find((item) => item._id === placement.companyId);
    const application = applications.find(
      (item) => item._id === placement.applicationId
    );
    const opportunity = application
      ? opportunities.find((item) => item._id === application.opportunityId)
      : null;
    const evaluation = evaluations.find(
      (item) => item.assignedOjtId === placement._id
    );

    if (!student || !company) {
      throw new Error(`Student or company seed data is missing for ${certificate._id}`);
    }

    const approvedHours = attendances
      .filter(
        (item) =>
          item.assignedOjtId === placement._id &&
          item.approvalStatus === "Approved"
      )
      .reduce((sum, item) => sum + Number(item.hoursLogged || 0), 0);

    await generateCertificatePdf({
      roleTitle: opportunity?.title,
      certificateId: certificate._id,
      verifyCode: certificate.verifyCode,
      issueDate: certificate.issueDate,
      collegeName: "Abeda Inamdar Senior College",
      studentName: student.name,
      rollNumber: student.rollNumber,
      department: student.department,
      companyName: company.companyName,
      startDate: placement.startDate,
      endDate: placement.endDate,
      approvedHours,
      totalMarks: evaluation?.totalMarks,
      signatory: "Head of Department, BCA Science",
      templatePath: company.certificateTemplateUrl,
      layout: company.certificateLayout,
    });

    if (!fs.existsSync(outputPath)) {
      throw new Error(`PDF generation did not create ${relativePath}`);
    }

    console.log(`Generated: ${relativePath}`);
  }
}

main().catch((error) => {
  console.error("Could not generate seeded certificate PDFs:", error.message);
  process.exitCode = 1;
});