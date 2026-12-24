// Private file serving. A file is sent only when the logged-in user may see the record that owns it.
const fs = require("fs");
const path = require("path");
const { Student, Company, Application, OJTOpportunity, AssignedOJT, FinalReport, WeeklyReport } = require("../models");
const { ROLES } = require("../constants/roles");
const { COMPANY } = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const certificateService = require("./certificate.service");

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");
const FOLDERS = ["resumes", "proofs", "logos", "reports", "diary", "certificates", "templates"];
const MIME = {
  ".pdf": "application/pdf", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
};

// stored as "uploads/<folder>/<name>" (older rows may use backslashes)
const storedPath = (folder, name) => new RegExp(`(^|[\\\\/])uploads[\\\\/]${folder}[\\\\/]${name.replace(/[.]/g, "\\.")}$`);
const notFound = () => ApiError.notFound("File not found", "FILE_NOT_FOUND");
const denied = () => ApiError.forbidden("You are not allowed to open this file", "FILE_FORBIDDEN");
const isStaff = (ctx) => [ROLES.COORDINATOR, ROLES.ADMIN].includes(ctx.user.role);

async function mentorHasStudent(ctx, studentId) {
  return ctx.user.role === ROLES.MENTOR && Boolean(await AssignedOJT.exists({ studentId, facultyId: ctx.profileId }));
}
async function mentorOwnsPlacement(ctx, ojtId) {
  return ctx.user.role === ROLES.MENTOR && Boolean(await AssignedOJT.exists({ _id: ojtId, facultyId: ctx.profileId }));
}
async function studentOwnsPlacement(ctx, ojtId) {
  return ctx.user.role === ROLES.STUDENT && Boolean(await AssignedOJT.exists({ _id: ojtId, studentId: ctx.profileId }));
}

async function checkResume(ctx, name) {
  const student = await Student.findOne({ resumeUrl: storedPath("resumes", name) }).lean();
  if (!student) throw notFound();
  if (isStaff(ctx)) return;
  if (ctx.user.role === ROLES.STUDENT && student._id === ctx.profileId) return;
  if (await mentorHasStudent(ctx, student._id)) return;
  if (ctx.user.role === ROLES.COMPANY) {
    const opportunityIds = await Application.distinct("opportunityId", { studentId: student._id });
    if (await OJTOpportunity.exists({ _id: { $in: opportunityIds }, companyId: ctx.companyId })) return;
  }
  throw denied();
}

async function checkCompanyFile(ctx, folder, name) {
  const field = { proofs: "proofUrl", logos: "logoUrl", templates: "certificateTemplateUrl" }[folder];
  const company = await Company.findOne({ [field]: storedPath(folder, name) }).lean();
  if (!company) throw notFound();
  if (isStaff(ctx)) return;
  if (ctx.user.role === ROLES.COMPANY && ctx.companyId === company._id) return;
  // a logo is not private once the company is approved (students see it on opportunities); proofs always stay private
  if (folder === "logos" && company.approvalStatus === COMPANY.APPROVED) return;
  throw denied();
}

async function checkPlacementFile(ctx, Model, field, name, folder) {
  const doc = await Model.findOne({ [field]: storedPath(folder, name) }).lean();
  if (!doc) throw notFound();
  if (isStaff(ctx)) return;
  if (await studentOwnsPlacement(ctx, doc.assignedOjtId)) return;
  if (await mentorOwnsPlacement(ctx, doc.assignedOjtId)) return;
  throw denied();
}

// Returns { absPath, fileName, mime } after the access check.
async function resolve(ctx, folder, name) {
  if (!FOLDERS.includes(folder)) throw notFound();
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(name) || name.includes("..")) throw notFound();

  if (folder === "certificates") {
    const certId = name.replace(/\.pdf$/i, "");
    const { absPath, fileName } = await certificateService.getDownload(ctx, certId);
    return { absPath, fileName, mime: MIME[".pdf"] };
  }

  if (folder === "resumes") await checkResume(ctx, name);
  else if (["proofs", "logos", "templates"].includes(folder)) await checkCompanyFile(ctx, folder, name);
  else if (folder === "reports") await checkPlacementFile(ctx, FinalReport, "fileUrl", name, folder);
  else await checkPlacementFile(ctx, WeeklyReport, "attachmentUrl", name, folder);

  const absPath = path.resolve(UPLOAD_ROOT, folder, name);
  if (!absPath.startsWith(UPLOAD_ROOT + path.sep)) throw notFound();
  if (!fs.existsSync(absPath)) throw ApiError.notFound("File is missing on the server", "FILE_MISSING");
  const mime = MIME[path.extname(name).toLowerCase()] || "application/octet-stream";
  return { absPath, fileName: name, mime };
}

module.exports = { resolve };
