const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");
const service = require("../services/studentOffer.service");

// studentId always comes from the token (req.profileId).
const withdraw = asyncHandler(async (req, res) => {
  ok(res, await service.withdrawApplication(req.profileId, req.params.id), "Application withdrawn");
});

const respond = asyncHandler(async (req, res) => {
  const data = await service.respondToOffer(req.profileId, req.params.id, req.body.action);
  ok(res, data, req.body.action === "accept" ? "Offer accepted" : "Offer declined");
});

module.exports = { withdraw, respond };
