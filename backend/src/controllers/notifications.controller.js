const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");
const service = require("../services/notificationInbox.service");

const list = asyncHandler(async (req, res) => ok(res, await service.list(req.user.id, req.query)));
const markRead = asyncHandler(async (req, res) => ok(res, await service.markRead(req.user.id, req.params.id), "Marked as read"));
const markAllRead = asyncHandler(async (req, res) => ok(res, await service.markAllRead(req.user.id), "All marked as read"));

module.exports = { list, markRead, markAllRead };
