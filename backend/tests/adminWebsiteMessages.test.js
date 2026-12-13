// Step 3 tests (W26 to W28 contact messages, W1 dashboard). No database needed.
// Covers TC-W12, S61, R25, WM4 (ipHash never returned), S55.
const fs = require("fs");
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

jest.mock("../src/middleware/authenticate", () => ({
  authenticate: (req, res, next) => {
    const role = req.headers["x-test-role"];
    if (!role) return res.status(401).json({ success: false, data: null, message: "Not logged in", code: "UNAUTHORIZED" });
    req.user = { id: req.headers["x-test-user"] || "U001", role };
    return next();
  },
}));
jest.mock("../src/utils/auditLog", () => ({ auditLog: jest.fn(async (...args) => { mockAudit.push(args); }) }));
jest.mock("../src/models", () =>
  require("./helpers/fakeDb").build(mockDb, {
    PageContent: "pagecontents", NewsItem: "newsitems", Faq: "faqs", SuccessStory: "successstories",
    PartnerCompany: "partnercompanies", MediaFile: "mediafiles", ContactMessage: "contactmessages", AuditLog: "auditlogs",
  })
);

const routes = require("../src/routes/admin-website.routes");
const { errorHandler } = require("../src/middleware/errorHandler");

const app = express();
app.use(express.json());
app.use("/api", routes);
app.use(errorHandler);

const as = (role, user) => ({ "x-test-role": role, ...(user ? { "x-test-user": user } : {}) });
const ADMIN = as("Administrator");
const msg = (id) => mockDb.contactmessages.find((m) => m._id === id);

beforeEach(() => {
  ["pagecontents", "newsitems", "faqs", "successstories", "partnercompanies", "mediafiles", "contactmessages"].forEach((n) => {
    mockDb[n] = JSON.parse(JSON.stringify(seed(n)));
  });
  // 12 website audit rows (oldest first) + 1 non-website row that must be ignored
  mockDb.auditlogs = Array.from({ length: 12 }, (_, i) => ({
    _id: `AL${100 + i}`, action: "website.news.publish", entity: "newsitems", entityId: "NW001", at: new Date(Date.UTC(2026, 11, 1, 10, i)).toISOString(),
  }));
  mockDb.auditlogs.push({ _id: "AL999", action: "settings.update", entity: "settings", entityId: "global", at: new Date(Date.UTC(2026, 11, 11)).toISOString() });
  mockAudit.length = 0;
});

describe("access control (S55)", () => {
  const calls = [
    ["get", "/api/admin/website/dashboard"], ["get", "/api/admin/website/messages"],
    ["get", "/api/admin/website/messages/CM001"], ["patch", "/api/admin/website/messages/CM001"],
  ];
  it.each(calls)("%s %s without token returns 401", async (m, p) => {
    expect((await request(app)[m](p)).status).toBe(401);
  });
  it.each(["Student", "CompanyCoordinator", "Faculty", "CollegeCoordinator"])("role %s gets 403", async (role) => {
    for (const [m, p] of calls) expect((await request(app)[m](p).set(as(role)).send({ status: "Closed" })).status).toBe(403);
  });
});

describe("W26 list messages", () => {
  it("returns all 5, newest first, without ipHash", async () => {
    const res = await request(app).get("/api/admin/website/messages").set(ADMIN);
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(5);
    expect(res.body.data.items.map((m) => m._id)).toEqual(["CM002", "CM001", "CM003", "CM004", "CM005"]);
    res.body.data.items.forEach((m) => expect(m).not.toHaveProperty("ipHash"));
  });
  it("filters by status", async () => {
    const res = await request(app).get("/api/admin/website/messages?status=New").set(ADMIN);
    expect(res.body.data.total).toBe(2);
    expect(res.body.data.items.every((m) => m.status === "New")).toBe(true);
  });
  it("paginates", async () => {
    const res = await request(app).get("/api/admin/website/messages?page=2&limit=2").set(ADMIN);
    expect(res.body.data).toMatchObject({ page: 2, limit: 2, total: 5, pages: 3 });
    expect(res.body.data.items.map((m) => m._id)).toEqual(["CM003", "CM004"]);
  });
  it("rejects a bad status, page 0 or limit 1000 (400)", async () => {
    for (const q of ["status=Deleted", "page=0", "limit=1000", "x=1"]) {
      expect((await request(app).get(`/api/admin/website/messages?${q}`).set(ADMIN)).status).toBe(400);
    }
  });
});

describe("W27 open a message (S61)", () => {
  it("marks a New message Read and stores who and when", async () => {
    const res = await request(app).get("/api/admin/website/messages/CM001").set(as("Administrator", "U002"));
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("Read");
    expect(res.body.data.handledByUserId).toBe("U002");
    expect(res.body.data.handledOn).toBeTruthy();
    expect(res.body.data).not.toHaveProperty("ipHash");
    expect(msg("CM001").status).toBe("Read");
    expect(mockAudit).toHaveLength(1);
    expect(mockAudit[0][1]).toBe("website.message.read");
  });
  it("does not change a message that is already Read or Replied, and writes no audit row", async () => {
    const res = await request(app).get("/api/admin/website/messages/CM004").set(ADMIN);
    expect(res.body.data.status).toBe("Replied");
    expect(res.body.data.handledByUserId).toBe("U002");
    expect(mockAudit).toHaveLength(0);
  });
  it("returns 404 for an unknown id and 400 for a bad id", async () => {
    expect((await request(app).get("/api/admin/website/messages/CM404").set(ADMIN)).status).toBe(404);
    expect((await request(app).get("/api/admin/website/messages/xyz").set(ADMIN)).status).toBe(400);
  });
});

describe("W28 update status and note (TC-W12)", () => {
  it("full path: open (Read) -> note -> Replied -> Closed", async () => {
    await request(app).get("/api/admin/website/messages/CM002").set(ADMIN);
    const note = await request(app).patch("/api/admin/website/messages/CM002").set(ADMIN).send({ internalNote: "Sent list of documents <b>by mail</b>" });
    expect(note.status).toBe(200);
    expect(note.body.data.internalNote).toBe("Sent list of documents by mail");
    expect(note.body.data.status).toBe("Read");

    const replied = await request(app).patch("/api/admin/website/messages/CM002").set(as("Administrator", "U002")).send({ status: "Replied" });
    expect(replied.body.data.status).toBe("Replied");
    expect(replied.body.data.handledByUserId).toBe("U002");

    const closed = await request(app).patch("/api/admin/website/messages/CM002").set(ADMIN).send({ status: "Closed", internalNote: "Done" });
    expect(closed.body.data).toMatchObject({ status: "Closed", internalNote: "Done", handledByUserId: "U001" });
    expect(mockAudit.map((a) => a[1])).toEqual(["website.message.read", "website.message.update", "website.message.update", "website.message.update"]);
  });

  it("never goes back: New and Read are rejected (400), Closed to Replied is 409", async () => {
    const patch = (id, body) => request(app).patch(`/api/admin/website/messages/${id}`).set(ADMIN).send(body);
    expect((await patch("CM003", { status: "New" })).status).toBe(400);
    expect((await patch("CM004", { status: "Read" })).status).toBe(400);
    const back = await patch("CM005", { status: "Replied" });
    expect(back.status).toBe(409);
    expect(back.body.code).toBe("INVALID_TRANSITION");
    expect(msg("CM005").status).toBe("Closed");
    expect(mockAudit).toHaveLength(0);
  });

  it("same status with a new note only changes the note (handledOn stays)", async () => {
    const handledOn = msg("CM004").handledOn;
    const res = await request(app).patch("/api/admin/website/messages/CM004").set(ADMIN).send({ status: "Replied", internalNote: "Also emailed" });
    expect(res.status).toBe(200);
    expect(res.body.data.internalNote).toBe("Also emailed");
    expect(msg("CM004").handledOn).toBe(handledOn);
  });

  it("an empty note clears it; empty body, unknown field and unknown message fail", async () => {
    const clear = await request(app).patch("/api/admin/website/messages/CM003").set(ADMIN).send({ internalNote: "" });
    expect(clear.body.data.internalNote).toBeNull();
    const patch = (id, body) => request(app).patch(`/api/admin/website/messages/${id}`).set(ADMIN).send(body);
    expect((await patch("CM003", {})).status).toBe(400);
    expect((await patch("CM003", { email: "x@y.com" })).status).toBe(400);
    expect((await patch("CM404", { status: "Closed" })).status).toBe(404);
  });
});

describe("W1 dashboard", () => {
  it("returns counts per status, unread messages and the last 10 website audit rows", async () => {
    const res = await request(app).get("/api/admin/website/dashboard").set(ADMIN);
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.pages).toEqual({ total: 3, published: 3, draftPending: 1 });
    expect(d.news).toEqual({ Draft: 1, Published: 4, Archived: 1 });
    expect(d.faqs).toEqual({ Draft: 1, Published: 6, Archived: 1 });
    expect(d.stories).toEqual({ Draft: 1, Published: 2, Archived: 1 });
    expect(d.partners).toEqual({ Draft: 1, Published: 4, Archived: 0 });
    expect(d.media.total).toBe(6);
    expect(d.messages).toEqual({ new: 2, total: 5 });
    expect(d.recentChanges).toHaveLength(10);
    expect(d.recentChanges[0]._id).toBe("AL111");
    expect(d.recentChanges.every((r) => r.action.startsWith("website."))).toBe(true);
  });
  it("unread count drops after opening a message", async () => {
    await request(app).get("/api/admin/website/messages/CM001").set(ADMIN);
    const res = await request(app).get("/api/admin/website/dashboard").set(ADMIN);
    expect(res.body.data.messages.new).toBe(1);
  });
});
