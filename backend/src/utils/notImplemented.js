// Placeholder for endpoints that are not built yet. Replace with the real controller.
module.exports = (owner, label) => (req, res) =>
  res.status(501).json({ success: false, data: null, message: `Not implemented yet: ${label} (owner: ${owner})`, code: "NOT_IMPLEMENTED" });
