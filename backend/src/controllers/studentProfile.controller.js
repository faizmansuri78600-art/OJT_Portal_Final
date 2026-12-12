const multer = require("multer");
const { upload } = require("../middleware/upload");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");
const service = require("../services/studentProfile.service");

// upload("resume") allows .pdf / .docx up to 5 MB. Multer's own errors have no HTTP status,
// so they are converted here (otherwise the client would see a 500).
const resumeUpload = upload("resume").single("file");

function receiveResume(req, res, next) {
  resumeUpload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") return next(new ApiError(413, "Resume is larger than 5 MB", "FILE_TOO_LARGE"));
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return next(ApiError.badRequest("Send one file in the form field named file", "UPLOAD_ERROR"));
      }
      return next(ApiError.badRequest("Invalid upload", "UPLOAD_ERROR"));
    }
    return next(err);
  });
}

// req.profileId comes from the token (authenticate), never from the client.
const getMe = asyncHandler(async (req, res) => {
  ok(res, await service.getMyProfile(req.profileId), "Profile loaded");
});

const updateMe = asyncHandler(async (req, res) => {
  ok(res, await service.updateMyProfile(req.profileId, req.body), "Profile updated");
});

const uploadResume = asyncHandler(async (req, res) => {
  ok(res, await service.saveResume(req.profileId, req.file), "Resume uploaded");
});

module.exports = { getMe, updateMe, receiveResume, uploadResume };
