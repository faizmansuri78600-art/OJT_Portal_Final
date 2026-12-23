const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const users = require("../services/adminUsers.service");
const stats = require("../services/adminStats.service");
const config = require("../services/adminConfig.service");

const dashboard = asyncHandler(async (req, res) => ok(res, await stats.dashboard()));
const analytics = asyncHandler(async (req, res) => ok(res, await stats.analytics()));
const reports = asyncHandler(async (req, res) => ok(res, await stats.reports()));
const exportCsv = asyncHandler(async (req, res) => {
  const { fileName, csv } = await stats.exportCsv(req.user, req.params.type);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.status(200).send(csv);
});

const listUsers = asyncHandler(async (req, res) => ok(res, await users.list(req.query)));
const createUser = asyncHandler(async (req, res) => created(res, await users.create(req.user, req.body), "User created. A temporary password was sent by email."));
const changeUserStatus = asyncHandler(async (req, res) => ok(res, await users.changeStatus(req.user, req.params.id, req.body), "User updated"));
const resetUserPassword = asyncHandler(async (req, res) => ok(res, await users.resetPassword(req.user, req.params.id), "Temporary password sent by email"));

const getSettings = asyncHandler(async (req, res) => ok(res, await config.getSettings()));
const updateSettings = asyncHandler(async (req, res) => ok(res, await config.updateSettings(req.user, req.body), "Settings saved. They apply to new placements only."));
const auditList = asyncHandler(async (req, res) => ok(res, await config.auditList(req.query)));
const reopenCompany = asyncHandler(async (req, res) => ok(res, await config.reopenCompany(req.user, req.params.id, req.body), "Company re-opened"));
const unlockEvaluation = asyncHandler(async (req, res) => ok(res, await config.unlockEvaluation(req.user, req.params.ojtId, req.body), "Evaluation unlocked"));
const revokeCertificate = asyncHandler(async (req, res) => ok(res, await config.revokeCertificate(req.user, req.params.id, req.body), "Certificate revoked"));

module.exports = {
  dashboard, analytics, reports, exportCsv, listUsers, createUser, changeUserStatus, resetUserPassword,
  getSettings, updateSettings, auditList, reopenCompany, unlockEvaluation, revokeCertificate,
};
