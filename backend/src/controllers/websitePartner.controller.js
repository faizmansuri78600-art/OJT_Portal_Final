const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const service = require("../services/websitePartner.service");

const list = asyncHandler(async (req, res) => ok(res, await service.listPartners(req.query), "Partners loaded"));
const create = asyncHandler(async (req, res) => created(res, await service.createPartner(req.user.id, req.body), "Partner created as Draft"));
const update = asyncHandler(async (req, res) => ok(res, await service.updatePartner(req.user.id, req.params.id, req.body), "Partner updated"));
const changeStatus = asyncHandler(async (req, res) =>
  ok(res, await service.changePartnerStatus(req.user.id, req.params.id, req.body.action), req.body.action === "publish" ? "Partner published" : "Partner archived"));
const remove = asyncHandler(async (req, res) => ok(res, await service.deletePartner(req.user.id, req.params.id), "Partner deleted"));

module.exports = { list, create, update, changeStatus, remove };
