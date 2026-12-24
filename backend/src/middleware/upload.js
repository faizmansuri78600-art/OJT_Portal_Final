const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const ApiError = require("../utils/ApiError");

// Files are stored outside any public folder (uploads/ is git-ignored and served ONLY by GET /files/:folder/:name).
const RULES = {
  resume: { folder: "resumes", max: 5 * 1024 * 1024, ext: [".pdf", ".docx"] },
  report: { folder: "reports", max: 10 * 1024 * 1024, ext: [".pdf", ".docx"] },
  proof: { folder: "proofs", max: 5 * 1024 * 1024, ext: [".pdf", ".jpg", ".jpeg", ".png"] },
  template: { folder: "templates", max: 5 * 1024 * 1024, ext: [".pdf", ".jpg", ".jpeg", ".png"] },
  logo: { folder: "logos", max: 2 * 1024 * 1024, ext: [".jpg", ".jpeg", ".png"] },
  diary: { folder: "diary", max: 5 * 1024 * 1024, ext: [".pdf", ".docx", ".jpg", ".jpeg", ".png"] },
};

// upload("resume").single("file")  -> req.file.path is the stored relative path
function upload(kind) {
  const rule = RULES[kind];
  if (!rule) throw new Error("Unknown upload kind: " + kind);
  const dir = path.join("uploads", rule.folder);
  fs.mkdirSync(dir, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString("hex") + path.extname(file.originalname).toLowerCase()),
    }),
    limits: { fileSize: rule.max, files: 1 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!rule.ext.includes(ext)) return cb(ApiError.badRequest("File type not allowed: " + ext, "FILE_TYPE"));
      cb(null, true);
    },
  });
}

module.exports = { upload, RULES };
