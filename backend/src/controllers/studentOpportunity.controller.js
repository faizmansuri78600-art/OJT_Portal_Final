const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");
const service = require("../services/studentOpportunity.service");

// Role, profile id and company id come from the token (authenticate), never from the client.
const caller = (req) => ({ role: req.user.role, profileId: req.profileId, companyId: req.companyId });

const list = asyncHandler(async (req, res) => {
  ok(res, await service.listOpportunities(caller(req), req.query), "Opportunities loaded");
});

const details = asyncHandler(async (req, res) => {
  ok(res, await service.getOpportunity(caller(req), req.params.id), "Opportunity loaded");
});

module.exports = { list, details };
