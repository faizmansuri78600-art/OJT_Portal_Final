const { Evaluation, Certificate, Student, Company, Faculty, Application, OJTOpportunity, Setting: Settings } = require("../models");
const crypto = require("crypto");
const idModule = require("../utils/nextId");
const pdfModule = require("../utils/certificatePdf"); // Junaid's util
const { httpError } = require("./companyProfile.service"); // Step 1
const {
  dayIST,
  requireApproved,
  ownPlacement,
  approvedHoursFor,
  sendNotification,
} = require("./companyShared"); // Step 4

const nextId = idModule.nextId || idModule;
const generateCertificatePdf = pdfModule.generateCertificatePdf || pdfModule;

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode() {
  const bytes = crypto.randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i += 1) out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  return `AISC-${out}`;
}

async function uniqueVerifyCode() {
  for (let i = 0; i < 5; i += 1) {
    const code = randomCode();
    const clash = await Certificate.findOne({ verifyCode: code }).select("_id").lean();
    if (!clash) return code;
  }
  throw httpError(500, "CODE_GENERATION_FAILED", "Could not generate a verification code, please retry");
}

// ONE place to adjust if Junaid's generateCertificatePdf has a different signature.
// Assumed: generateCertificatePdf(dataObject) -> path string (or { path | url | certificateUrl }).
async function buildCertificatePdf(data) {
  const result = await generateCertificatePdf(data);
  const url = typeof result === "string" ? result : result?.path || result?.url || result?.certificateUrl;
  if (!url) throw httpError(500, "PDF_FAILED", "Certificate PDF could not be generated");
  return String(url).replace(/\\/g, "/");
}

// R15 / D5: only after the College Coordinator finalised the result, total >= pass mark,
// placement Completed, issued by the Company Coordinator of that placement, one per placement.
async function issue(companyId, profileId, ojtId) {
  await requireApproved(companyId);
  const placement = await ownPlacement(companyId, ojtId); // 404 for another company's placement

  if (placement.status !== "Completed") {
    throw httpError(409, "NOT_COMPLETED", "A certificate can only be issued for a Completed placement"); // S49
  }

  const evaluation = await Evaluation.findOne({ assignedOjtId: ojtId }).lean();
  if (!evaluation || evaluation.resultStatus !== "Finalized") {
    throw httpError(409, "NOT_FINALIZED", "The College Coordinator has not finalised the result yet"); // S49
  }

  const settings = await Settings.findById("global").lean();
  const passMark = settings?.passMark ?? 40;
  if (typeof evaluation.totalMarks !== "number" || evaluation.totalMarks < passMark) {
    throw httpError(409, "BELOW_PASS_MARK", `Total marks are below the pass mark (${passMark}). No certificate`); // S37
  }

  const already = await Certificate.findOne({ assignedOjtId: ojtId }).select("_id").lean();
  if (already) throw httpError(409, "ALREADY_ISSUED", "A certificate already exists for this placement");

  const [student, company, hours] = await Promise.all([
    Student.findById(placement.studentId).select("userId name rollNumber department").lean(),
    Company.findById(companyId).select("companyName certificateTemplateUrl certificateLayout").lean(),
    approvedHoursFor([ojtId]),
  ]);
  const approvedHours = hours.get(ojtId) || 0;

  const _id = await nextId("certificates");
  const verifyCode = await uniqueVerifyCode();
  const issueDate = dayIST();

  const application = await Application.findById(placement.applicationId).lean();
  const opportunity = application ? await OJTOpportunity.findById(application.opportunityId).lean() : null;

  const certificateUrl = await buildCertificatePdf({
    roleTitle: opportunity?.title,
    certificateId: _id,
    verifyCode,
    issueDate,
    collegeName: "Abeda Inamdar Senior College",
    studentName: student?.name,
    rollNumber: student?.rollNumber,
    department: student?.department,
    companyName: company?.companyName,
    startDate: placement.startDate,
    endDate: placement.endDate,
    approvedHours,
    totalMarks: evaluation.totalMarks,
    signatory: "Head of Department, BCA Science",
    templatePath: company?.certificateTemplateUrl,
    layout: company?.certificateLayout,
  });

  let created;
  try {
    created = await Certificate.create({
      _id,
      assignedOjtId: ojtId,
      issuedByCoordinatorId: profileId,
      issueDate,
      certificateUrl,
      status: "Issued",
      verifyCode,
    });
  } catch (err) {
    if (err && err.code === 11000) {
      throw httpError(409, "ALREADY_ISSUED", "A certificate already exists for this placement");
    }
    throw err;
  }

  const mentor = placement.facultyId ? await Faculty.findById(placement.facultyId).select("userId").lean() : null;
  await sendNotification(student?.userId, "Your OJT certificate has been issued. You can download it now.", "/student/certificates");
  await sendNotification(mentor?.userId, `OJT certificate issued for ${student?.name || "your student"}.`, "/mentor/students");

  return created.toObject();
}

module.exports = { issue };
