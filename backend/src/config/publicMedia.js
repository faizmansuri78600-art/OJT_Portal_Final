// public-media/ holds ONLY approved website images (WM2, R23). It is separate from uploads/ (private).
const fs = require("fs");
const path = require("path");

const PUBLIC_MEDIA_DIR = path.join(__dirname, "..", "..", "public-media");
const PUBLIC_MEDIA_URL = "/public-media";

const ensurePublicMediaDir = () => fs.mkdirSync(PUBLIC_MEDIA_DIR, { recursive: true });
const mediaUrl = (fileName) => `${PUBLIC_MEDIA_URL}/${fileName}`;

module.exports = { PUBLIC_MEDIA_DIR, PUBLIC_MEDIA_URL, ensurePublicMediaDir, mediaUrl };
