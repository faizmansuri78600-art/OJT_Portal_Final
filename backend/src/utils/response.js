// Every route answers with { success, data, message, code }
const ok = (res, data = null, message = "OK", status = 200) =>
  res.status(status).json({ success: true, data, message, code: "OK" });
const created = (res, data = null, message = "Created") => ok(res, data, message, 201);

module.exports = { ok, created };
