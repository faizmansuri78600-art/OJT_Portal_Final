const messages = require("../services/website-message.service");
const dashboard = require("../services/website-dashboard.service");
const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");

const getDashboard = asyncHandler(async (req, res) => ok(res, await dashboard.getDashboard(), "Website dashboard loaded"));
const list = asyncHandler(async (req, res) => ok(res, await messages.listMessages(req.query), "Messages loaded"));
const open = asyncHandler(async (req, res) => ok(res, await messages.openMessage(req.user, req.params.id), "Message loaded"));
const update = asyncHandler(async (req, res) => ok(res, await messages.updateMessage(req.user, req.params.id, req.body), "Message updated"));

module.exports = { getDashboard, list, open, update };
