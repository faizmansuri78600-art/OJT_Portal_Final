const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");
const service = require("../services/studentOjt.service");

const mine = asyncHandler(async (req, res) => {
  ok(res, await service.getMyOjt(req.profileId), "OJT loaded");
});

module.exports = { mine };
