// Simple logger. Never log passwords, tokens or full request bodies.
const isProd = process.env.NODE_ENV === "production";
module.exports = {
  info: (...a) => console.log("[info]", ...a),
  warn: (...a) => console.warn("[warn]", ...a),
  error: (...a) => console.error("[error]", ...a),
  debug: (...a) => { if (!isProd) console.log("[debug]", ...a); },
};
