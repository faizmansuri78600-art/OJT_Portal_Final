const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { ensurePublicMediaDir } = require("./config/publicMedia");

const app = express();
ensurePublicMediaDir(); // public-media/ is created at start-up (git-ignored)

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));

// uploads/ is NOT served statically. Private files go through GET /api/files/:folder/:name

// Website images only. Separate from uploads/ (WM2).
app.use("/public-media", require("./routes/public-media.routes"));

app.get("/api/health", (req, res) => res.json({ success: true, data: { status: "ok" }, message: "OK", code: "OK" }));
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
