const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/response");
const media = require("../services/media.service");

module.exports = {
  upload: asyncHandler(async (req, res) => created(res, await media.uploadMedia(req.user, req.file, req.body), "Image uploaded")),
  list: asyncHandler(async (req, res) => ok(res, await media.listMedia(), "Media loaded")),
  remove: asyncHandler(async (req, res) => ok(res, await media.deleteMedia(req.user, req.params.id), "Image deleted")),
};
