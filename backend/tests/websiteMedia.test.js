// Junaid: media library W23 to W25 and the /public-media route. Covers TC-W06 (media), TC-W08, TC-W20, S55, S57, R23, R27.
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const request = require("supertest");
const { EJSON } = require("bson");

const dataDir = path.join(__dirname, "..", "..", "database", "atlas-data");
const seed = (name) => {
  const file = fs.readdirSync(dataDir).find((f) => f.endsWith(`_${name}.json`));
  return EJSON.deserialize(JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8")));
};

const mockDb = {};
const mockAudit = [];
const mockDir = fs.mkdtempSync(path.join(os.tmpdir(), "pubmedia-"));
let mockSeq = 100;

jest.mock("../src/middleware/authenticate", () => ({
  authenticate: (req, res, next) => {
    const role = req.headers["x-test-role"];
    if (!role) return res.status(401).json({ success: false, data: null, message: "Not logged in", code: "UNAUTHORIZED" });
    req.user = { id: "U001", role };
    return next();
  },
}));
jest.mock("../src/utils/auditLog", () => ({ auditLog: jest.fn(async (...a) => { mockAudit.push(a); }) }));
jest.mock("../src/utils/nextId", () => jest.fn(async () => `MF${++mockSeq}`));
jest.mock("../src/config/publicMedia", () => ({
  PUBLIC_MEDIA_DIR: mockDir,
  PUBLIC_MEDIA_URL: "/public-media",
  ensurePublicMediaDir: () => {},
  mediaUrl: (f) => `/public-media/${f}`,
}));
jest.mock("../src/models", () => {
  const db = require("./helpers/fakeDb").build(mockDb, {
    SiteSetting: "sitesettings", PageContent: "pagecontents", NewsItem: "newsitems", SuccessStory: "successstories",
    PartnerCompany: "partnercompanies", MediaFile: "mediafiles",
  });
  // MediaFile.create returns the stored document, like Mongoose does (with toObject).
  const create = db.MediaFile.create;
  db.MediaFile.create = async (d) => { const x = await create(d); return { ...x, toObject: () => x }; };
  return db;
});

const mediaRoutes = require("../src/routes/admin-website-media.routes");
const publicMediaRoutes = require("../src/routes/public-media.routes");
const { errorHandler } = require("../src/middleware/errorHandler");

const app = express();
app.use(express.json());
app.use("/public-media", publicMediaRoutes);
app.use("/api", mediaRoutes);
app.use(errorHandler);

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 2)]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(32)]);
const EXE = Buffer.concat([Buffer.from("MZ"), Buffer.alloc(200, 3)]);

const admin = (req) => req.set("x-test-role", "Administrator");
const filesInDir = () => fs.readdirSync(mockDir);

beforeEach(() => {
  ["sitesettings", "pagecontents", "newsitems", "successstories", "partnercompanies", "mediafiles"].forEach((n) => { mockDb[n] = seed(n); });
  fs.readdirSync(mockDir).forEach((f) => fs.unlinkSync(path.join(mockDir, f)));
  mockAudit.length = 0;
});
afterAll(() => fs.rmSync(mockDir, { recursive: true, force: true }));

describe("access (S55, TC-W06)", () => {
  test.each([["post", "/api/admin/website/media"], ["get", "/api/admin/website/media"], ["delete", "/api/admin/website/media/MF001"]])("%s %s: 401 without token", async (m, url) => {
    expect((await request(app)[m](url)).status).toBe(401);
  });
  test.each(["Student", "CompanyCoordinator", "Faculty", "CollegeCoordinator"])("403 for %s", async (role) => {
    expect((await request(app).get("/api/admin/website/media").set("x-test-role", role)).status).toBe(403);
    expect((await request(app).post("/api/admin/website/media").set("x-test-role", role).attach("file", PNG, "a.png")).status).toBe(403);
    expect((await request(app).delete("/api/admin/website/media/MF006").set("x-test-role", role)).status).toBe(403);
  });
});

describe("W23 upload (TC-W08, S57, R23)", () => {
  test.each([["a.png", PNG, "image/png", ".png"], ["b.jpg", JPG, "image/jpeg", ".jpg"], ["c.webp", WEBP, "image/webp", ".webp"]])(
    "%s is stored with a random name, in public-media, with a database record and an audit row",
    async (name, buf, mime, ext) => {
      const before = mockDb.mediafiles.length;
      const res = await admin(request(app).post("/api/admin/website/media")).field("altText", "Hero <b>photo</b>").attach("file", buf, name);
      expect(res.status).toBe(201);
      expect(res.body.data.mimeType).toBe(mime);
      expect(res.body.data.fileName).toMatch(new RegExp(`^[a-f0-9]{16}\\${ext}$`));
      expect(res.body.data.fileName).not.toContain(name.split(".")[0] === "a" ? "a." : "zzz");
      expect(res.body.data.altText).toBe("Hero photo");
      expect(res.body.data.url).toBe(`/public-media/${res.body.data.fileName}`);
      expect(filesInDir()).toEqual([res.body.data.fileName]);
      expect(mockDb.mediafiles).toHaveLength(before + 1);
      expect(mockAudit.some((a) => a[1] === "website.media.upload")).toBe(true);
    }
  );

  test.each([
    ["an .exe", EXE, "virus.exe"],
    ["an .svg", Buffer.from("<svg onload=alert(1)></svg>"), "pic.svg"],
    ["a .pdf", Buffer.from("%PDF-1.4 test file content"), "doc.pdf"],
    ["an .exe renamed to .png", EXE, "virus.png"],
    ["a text file renamed to .jpg", Buffer.from("just some text, not an image at all"), "fake.jpg"],
  ])("rejects %s, nothing stored", async (label, buf, name) => {
    const before = mockDb.mediafiles.length;
    const res = await admin(request(app).post("/api/admin/website/media")).attach("file", buf, name);
    expect(res.status).toBe(400);
    expect(filesInDir()).toEqual([]);
    expect(mockDb.mediafiles).toHaveLength(before);
  });

  test("rejects a 3 MB PNG", async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]);
    const res = await admin(request(app).post("/api/admin/website/media")).attach("file", big, "big.png");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("FILE_TOO_LARGE");
    expect(filesInDir()).toEqual([]);
  });

  test("400 when no file is sent", async () => {
    expect((await admin(request(app).post("/api/admin/website/media")).send({})).status).toBe(400);
  });
});

describe("W24 list", () => {
  test("lists all 6 images with a public url and where each is used", async () => {
    const res = await admin(request(app).get("/api/admin/website/media"));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(6);
    const byId = Object.fromEntries(res.body.data.map((m) => [m._id, m]));
    expect(byId.MF001.usage.site).toBe(1);   // site logo
    expect(byId.MF002.usage.pages).toBeGreaterThan(0); // home hero
    expect(byId.MF003.usage.news).toBe(1);
    expect(byId.MF005.usage.stories).toBe(1);
    expect(byId.MF001.url).toMatch(/^\/public-media\/.+\.png$/);
  });
});

describe("W25 delete (R27, S64)", () => {
  test("409 when a Published item or the live site uses the image; file and record stay", async () => {
    fs.writeFileSync(path.join(mockDir, mockDb.mediafiles.find((m) => m._id === "MF003").fileName), PNG);
    for (const id of ["MF001", "MF002", "MF003", "MF005"]) {
      const res = await admin(request(app).delete(`/api/admin/website/media/${id}`));
      expect(res.status).toBe(409);
    }
    expect(mockDb.mediafiles).toHaveLength(6);
    expect(filesInDir()).toHaveLength(1);
  });

  test("an unused image is deleted (record and file) and audited", async () => {
    const up = await admin(request(app).post("/api/admin/website/media")).attach("file", PNG, "x.png");
    const id = up.body.data._id;
    const del = await admin(request(app).delete(`/api/admin/website/media/${id}`));
    expect(del.status).toBe(200);
    expect(filesInDir()).toEqual([]);
    expect(mockDb.mediafiles.find((m) => m._id === id)).toBeUndefined();
    expect(mockAudit.some((a) => a[1] === "website.media.delete")).toBe(true);
  });

  test("404 for unknown id, 400 for a bad id", async () => {
    expect((await admin(request(app).delete("/api/admin/website/media/MF999"))).status).toBe(404);
    expect((await admin(request(app).delete("/api/admin/website/media/abc"))).status).toBe(400);
  });
});

describe("/public-media route (WM2, TC-W20)", () => {
  test("serves an existing image with safe headers", async () => {
    fs.writeFileSync(path.join(mockDir, "7f3a91c2b4d8.png"), PNG);
    const res = await request(app).get("/public-media/7f3a91c2b4d8.png");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/image\/png/);
    expect(res.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  test.each([
    "/public-media/../uploads/resumes/anything.pdf",
    "/public-media/%2e%2e/uploads/x.png",
    "/public-media/..%2Fuploads%2Fx.png",
    "/public-media/%2e%2e%2f%2e%2e%2fpackage.json",
    "/public-media/",
    "/public-media/sub/dir",
    "/public-media/.env",
    "/public-media/notes.txt",
    "/public-media/missing0000.png",
  ])("%s is not served (404 or 400)", async (url) => {
    const res = await request(app).get(url);
    expect([400, 404]).toContain(res.status);
  });
});
