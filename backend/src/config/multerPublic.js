// Upload for website images (R23). Memory storage: nothing touches the disk until the server has checked
// the real file type from its bytes (media.service.js). Only Administrator routes use it.
const multer = require("multer");
const path = require("path");
const ApiError = require("../utils/ApiError");

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXT = [".jpg", ".jpeg", ".png", ".webp"];

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 5 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) return cb(ApiError.badRequest("Only JPG, PNG or WebP images are allowed", "FILE_TYPE"));
    return cb(null, true);
  },
}).single("file");

// uploadPublic: same as upload("x").single("file") but turns multer errors into clean 400 answers.
const uploadPublic = (req, res, next) =>
  uploader(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") return next(ApiError.badRequest("Image is larger than 2 MB", "FILE_TOO_LARGE"));
    if (err.name === "MulterError") return next(ApiError.badRequest("Upload one image in the field named file", "FILE_INVALID"));
    return next(err);
  });

module.exports = { uploadPublic, MAX_BYTES, ALLOWED_EXT };
