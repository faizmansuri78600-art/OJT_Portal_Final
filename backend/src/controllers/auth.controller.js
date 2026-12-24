const multer = require("multer");
const fs = require("fs");
const { upload } = require("../middleware/upload");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const service = require("../services/auth.service");
const { ROLES } = require("../constants/roles");
const { assertRealFile } = require("../utils/fileSignature");

// Optional company proof (PDF / JPG / PNG, 5 MB), sent as multipart field "proof".
const proofUpload = upload("proof").single("proof");
function receiveProof(req, res, next) {
  proofUpload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") return next(new ApiError(413, "Proof file is larger than 5 MB", "FILE_TOO_LARGE"));
      return next(ApiError.badRequest("Send one file in the form field named proof", "UPLOAD_ERROR"));
    }
    return next(err);
  });
}

// when validation fails after the file was stored, remove it again
function dropProofOnError(err, req, res, next) {
  if (req.file && req.file.path) fs.unlink(req.file.path, () => {});
  next(err);
}

const register = asyncHandler(async (req, res) => {
  if (req.body.role === ROLES.COMPANY) {
    if (!req.file) throw ApiError.badRequest("Company proof letter is required", "PROOF_REQUIRED");
    assertRealFile(req.file);
  }
  const data = await service.register(req.body, req.file);
  return created(res, data, "Registration successful. Check your email to verify your account.");
});
const login = asyncHandler(async (req, res) => ok(res, await service.login(req.body), "Login successful"));
const verifyEmail = asyncHandler(async (req, res) => ok(res, await service.verifyEmail(req.params.token), "Email verified. You can log in now."));
const resendVerification = asyncHandler(async (req, res) => {
  await service.resendVerification(req.body);
  return ok(res, null, "If the account exists and is not verified, a new link has been sent.");
});
const forgotPassword = asyncHandler(async (req, res) => {
  await service.forgotPassword(req.body);
  return ok(res, null, "If the email is registered, a reset link has been sent.");
});
const resetPassword = asyncHandler(async (req, res) => {
  await service.resetPassword(req.body);
  return ok(res, null, "Password changed. You can log in now.");
});
const me = asyncHandler(async (req, res) => ok(res, await service.me(req)));
const changePassword = asyncHandler(async (req, res) => {
  await service.changePassword(req.user.id, req.body);
  return ok(res, null, "Password changed");
});
const logout = asyncHandler(async (req, res) => ok(res, null, "Logged out"));

module.exports = {
  receiveProof, dropProofOnError, register, login, verifyEmail, resendVerification, forgotPassword, resetPassword, me, changePassword, logout,
};
