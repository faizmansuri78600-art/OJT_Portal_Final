// OWNER: Hafsa. Certificate format upload/preview and proof letter upload.
const router = require("express").Router();
const fs = require("fs");
const multer = require("multer");
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { upload } = require("../middleware/upload");
const { ROLES } = require("../constants/roles");
const { Company } = require("../models");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");
const { assertRealFile } = require("../utils/fileSignature");
const { requireApproved } = require("../services/companyShared");
const { renderOnTemplate, loadTemplate } = require("../utils/certificateTemplate");

const company = [authenticate, authorize(ROLES.COMPANY)];
const receive = (kind) => (req, res, next) =>
  upload(kind).single("file")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) return next(ApiError.badRequest(err.code === "LIMIT_FILE_SIZE" ? "File is larger than 5 MB" : err.message, "UPLOAD_ERROR"));
    return next(err);
  });
const drop = (file) => file && fs.unlink(file.path, () => {});
const stored = (file) => file.path.replace(/\\/g, "/");

router.post("/companies/me/certificate-template", ...company, receive("template"), asyncHandler(async (req, res) => {
  try {
    await requireApproved(req.companyId);
    const current = await Company.findById(req.companyId).lean();
    const layout = {};
    for (const key of ["nameY", "detailsY", "footerY"]) {
      const n = Number(req.body[key]);
      if (!(n >= 5 && n <= 95)) throw ApiError.badRequest("Positions must be between 5 and 95", "VALIDATION_ERROR");
      layout[key] = n;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(req.body.color || "")) throw ApiError.badRequest("Pick a text colour", "VALIDATION_ERROR");
    layout.color = req.body.color;

    const set = { certificateLayout: layout };
    if (req.file) {
      assertRealFile(req.file);
      await loadTemplate(req.file.path).catch(() => { throw ApiError.badRequest("This file cannot be used. Upload an unlocked PDF, PNG or JPG.", "BAD_TEMPLATE"); });
      set.certificateTemplateUrl = stored(req.file);
    } else if (!current.certificateTemplateUrl) {
      throw ApiError.badRequest("Choose your certificate format file", "NO_FILE");
    }
    await Company.findByIdAndUpdate(req.companyId, { $set: set });
    return ok(res, set, "Certificate format saved");
  } catch (err) {
    drop(req.file);
    throw err;
  }
}));

router.get("/companies/me/certificate-template/preview", ...company, asyncHandler(async (req, res) => {
  const doc = await Company.findById(req.companyId).lean();
  if (!doc?.certificateTemplateUrl || !fs.existsSync(doc.certificateTemplateUrl)) throw ApiError.notFound("Upload a certificate format first", "NO_TEMPLATE");
  const pdf = await renderOnTemplate(doc.certificateTemplateUrl, doc.certificateLayout, {
    studentName: "Sample Student", rollNumber: "S0000", companyName: doc.companyName, startDate: "2026-06-01", endDate: "2026-07-31",
    approvedHours: 120, totalMarks: 80, certificateId: "PREVIEW", verifyCode: "AISC-SAMPLE", issueDate: "2026-08-01",
  });
  res.type("application/pdf").send(pdf);
}));

// Proof letter from the profile page: while not approved, or when none is on record.
router.post("/companies/me/proof", ...company, receive("proof"), asyncHandler(async (req, res) => {
  try {
    if (!req.file) throw ApiError.badRequest("Choose your proof letter", "NO_FILE");
    const doc = await Company.findById(req.companyId).lean();
    if (!doc) throw ApiError.notFound("Company not found", "COMPANY_NOT_FOUND");
    if (doc.approvalStatus === "Approved" && doc.proofUrl && fs.existsSync(doc.proofUrl)) throw ApiError.forbidden("The proof letter is locked after approval", "PROOF_LOCKED");
    assertRealFile(req.file);
    await Company.findByIdAndUpdate(req.companyId, { $set: { proofUrl: stored(req.file) } });
    return ok(res, null, "Proof letter uploaded");
  } catch (err) {
    drop(req.file);
    throw err;
  }
}));

module.exports = router;
