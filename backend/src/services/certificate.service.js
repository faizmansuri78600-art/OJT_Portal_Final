// OWNER: Sameer. Student certificate list and the access-controlled download (scenario S38).
const path = require("path");
const fs = require("fs");
const { Certificate, AssignedOJT, Company } = require("../models");
const { ROLES } = require("../constants/roles");
const ST = require("../constants/statuses");
const ApiError = require("../utils/ApiError");
const c = require("./activityCommon.service");

async function listMine(studentId) {
  const placements = await AssignedOJT.find({ studentId }).lean();
  if (!placements.length) return { items: [] };
  const certs = await Certificate.find({ assignedOjtId: { $in: placements.map((p) => p._id) } }).sort({ issueDate: -1 }).lean();
  const companies = await Company.find({ _id: { $in: placements.map((p) => p.companyId) } }).select("companyName").lean();
  const companyName = new Map(companies.map((x) => [x._id, x.companyName]));
  const byId = new Map(placements.map((p) => [p._id, p]));
  return {
    items: certs.map((ct) => {
      const p = byId.get(ct.assignedOjtId);
      return {
        _id: ct._id, assignedOjtId: ct.assignedOjtId, issueDate: ct.issueDate, status: ct.status, verifyCode: ct.verifyCode,
        revokedReason: ct.revokedReason, companyName: companyName.get(p.companyId) || null, startDate: p.startDate, endDate: p.endDate,
        canDownload: ct.status === ST.CERT.ISSUED, // the stored file path is never sent to the client
      };
    }),
  };
}

// ctx = { user: { role }, profileId, companyId }. Returns { absPath, fileName } after the access check.
async function getDownload(ctx, id) {
  const cert = await Certificate.findById(id).lean();
  if (!cert) throw ApiError.notFound("Certificate not found");
  const placement = await AssignedOJT.findById(cert.assignedOjtId).lean();
  if (!placement) throw ApiError.notFound("Certificate not found");

  const role = ctx.user.role;
  let allowed = false;
  if (role === ROLES.STUDENT) allowed = placement.studentId === ctx.profileId;
  else if (role === ROLES.COMPANY) allowed = placement.companyId === ctx.companyId; // any coordinator of the issuing company
  else if (role === ROLES.MENTOR) allowed = placement.facultyId === ctx.profileId;
  else if (role === ROLES.COORDINATOR || role === ROLES.ADMIN) allowed = true;
  if (!allowed) throw ApiError.forbidden(); // S38

  if (cert.status === ST.CERT.REVOKED && role !== ROLES.ADMIN) {
    throw ApiError.conflict("This certificate has been revoked", "CERT_REVOKED");
  }

  const absPath = path.resolve(process.cwd(), cert.certificateUrl || "");
  if (!cert.certificateUrl || !absPath.startsWith(c.UPLOAD_ROOT + path.sep)) throw ApiError.notFound("Certificate file not found");
  if (!fs.existsSync(absPath)) throw ApiError.notFound("Certificate file not found. Ask the company coordinator to issue it again.", "FILE_MISSING");
  return { absPath, fileName: `${cert._id}.pdf` };
}

module.exports = { listMine, getDownload };
