const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const service = require("../services/studentApplication.service");

const apply = asyncHandler(async (req, res) => {
  created(res, await service.applyToOpportunity(req.profileId, req.body), "Application submitted");
});

const listMine = asyncHandler(async (req, res) => {
  ok(res, await service.listMine(req.profileId, req.query), "Applications loaded");
});

module.exports = { apply, listMine };
