const asyncHandler = require("../utils/asyncHandler");
const service = require("../services/files.service");

const getFile = asyncHandler(async (req, res) => {
  const { absPath, fileName, mime } = await service.resolve(req, req.params.folder, req.params.name);
  res.setHeader("Content-Type", mime);
  res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");
  res.sendFile(absPath, { dotfiles: "deny" }, (err) => {
    if (err && !res.headersSent) res.status(404).json({ success: false, data: null, message: "File not found", code: "FILE_NOT_FOUND" });
  });
});

module.exports = { getFile };
