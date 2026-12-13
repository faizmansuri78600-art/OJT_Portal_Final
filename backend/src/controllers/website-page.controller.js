const service = require("../services/website.service");
const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");

const getSite = asyncHandler(async (req, res) => ok(res, await service.getSite(), "Site settings loaded"));
const updateSite = asyncHandler(async (req, res) => ok(res, await service.updateSite(req.user, req.body), "Site settings saved"));

const listPages = asyncHandler(async (req, res) => ok(res, await service.listPages(), "Pages loaded"));
const saveDraft = asyncHandler(async (req, res) =>
  ok(res, await service.saveDraft(req.user, req.params.pageKey, req.body), "Draft saved"));
const publish = asyncHandler(async (req, res) =>
  ok(res, await service.publishPage(req.user, req.params.pageKey, req.body.version), "Page published"));
const rollback = asyncHandler(async (req, res) =>
  ok(res, await service.rollbackPage(req.user, req.params.pageKey, req.body.version), "Page rolled back"));

module.exports = { getSite, updateSite, listPages, saveDraft, publish, rollback };
