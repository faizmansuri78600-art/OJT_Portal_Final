const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const service = require("../services/websiteStory.service");

const list = asyncHandler(async (req, res) => ok(res, await service.listStories(req.query), "Stories loaded"));
const create = asyncHandler(async (req, res) => created(res, await service.createStory(req.user.id, req.body), "Story created as Draft"));
const update = asyncHandler(async (req, res) => ok(res, await service.updateStory(req.user.id, req.params.id, req.body), "Story updated"));
const changeStatus = asyncHandler(async (req, res) =>
  ok(res, await service.changeStoryStatus(req.user.id, req.params.id, req.body.action), req.body.action === "publish" ? "Story published" : "Story archived"));
const remove = asyncHandler(async (req, res) => ok(res, await service.deleteStory(req.user.id, req.params.id), "Story deleted"));

module.exports = { list, create, update, changeStatus, remove };
