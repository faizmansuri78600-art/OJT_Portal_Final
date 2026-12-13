// Serves website images from public-media/ at /public-media/<file> (WM2, TC-W20).
// Own route (not express.static): only a plain random file name is accepted, so ../, sub folders,
// dotfiles and directory listings can never reach uploads/ or anything else.
const router = require("express").Router();
const path = require("path");
const { PUBLIC_MEDIA_DIR } = require("../config/publicMedia");

const SAFE_NAME = /^[a-f0-9]{8,64}\.(png|jpg|jpeg|webp)$/;
const notFound = (res) => res.status(404).json({ success: false, data: null, message: "Not found", code: "NOT_FOUND" });

router.get("/:name", (req, res) => {
  const { name } = req.params;
  if (!SAFE_NAME.test(name)) return notFound(res);
  // Pages on another origin (the React app) must be allowed to show these images; helmet's default would block them.
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  return res.sendFile(path.join(PUBLIC_MEDIA_DIR, name), { dotfiles: "deny", maxAge: "1d", headers: { "X-Content-Type-Options": "nosniff" } }, (err) => {
    if (err && !res.headersSent) notFound(res);
  });
});

router.use((req, res) => notFound(res));

module.exports = router;
