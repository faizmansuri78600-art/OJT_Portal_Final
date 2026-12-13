// Junaid: public routes P1 to P8. No database needed. Covers TC-W01, TC-W07, TC-W09, TC-W10, TC-W11, TC-W13, TC-W17, S50, S56, S58 to S60, S62, S66.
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
const mockNotifications = [];
let mockIdSeq = 100;

jest.mock("../src/models", () =>
  require("./helpers/fakeDb").build(mockDb, {
    SiteSetting: "sitesettings", PageContent: "pagecontents", NewsItem: "newsitems", Faq: "faqs", SuccessStory: "successstories",
    PartnerCompany: "partnercompanies", MediaFile: "mediafiles", ContactMessage: "contactmessages", Company: "companies", User: "users",
  })
);
jest.mock("../src/utils/nextId", () => jest.fn(async () => `CM${++mockIdSeq}`));
jest.mock("../src/services/notification.service", () => ({ notify: jest.fn(async (userId, n) => { mockNotifications.push({ userId, ...n }); }) }));

const { errorHandler } = require("../src/middleware/errorHandler");

// Fresh route module per app, so every test starts with empty rate-limit counters.
function makeApp() {
  let publicRoutes;
  jest.isolateModules(() => { publicRoutes = require("../src/routes/public.routes"); });
  const app = express();
  app.use(express.json());
  app.use("/api", publicRoutes);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  ["sitesettings", "pagecontents", "newsitems", "faqs", "successstories", "partnercompanies", "mediafiles", "contactmessages", "companies", "users"]
    .forEach((n) => { mockDb[n] = seed(n === "sitesettings" ? "sitesettings" : n); });
  mockNotifications.length = 0;
});

const FORBIDDEN = ["createdByUserId", "createdByRole", "updatedByUserId", "handledByUserId", "internalNote", "ipHash", "draft", "previous", "consentConfirmed", "version", "updatedAt", "logoMediaId", "coverMediaId", "photoMediaId", "imageMediaId", "companyId", "status"];
const keysDeep = (x, out = new Set()) => {
  if (Array.isArray(x)) x.forEach((i) => keysDeep(i, out));
  else if (x && typeof x === "object") Object.entries(x).forEach(([k, v]) => { out.add(k); keysDeep(v, out); });
  return out;
};

describe("TC-W01 public routes return only Published content, no internal fields", () => {
  const app = makeApp();

  test("P1 site settings", async () => {
    const res = await request(app).get("/api/public/site");
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
    expect(res.body.data.collegeName).toBe("Abeda Inamdar Senior College");
    expect(res.body.data.logoUrl).toMatch(/^\/public-media\/.+\.png$/);
    expect(res.body.data.updatedByUserId).toBeUndefined();
  });

  test("P2 pages: published text only, never the draft (S51)", async () => {
    const res = await request(app).get("/api/public/pages/home");
    expect(res.status).toBe(200);
    const hero = res.body.data.sections.find((s) => s.key === "hero");
    expect(hero.title).toBe("On-the-Job Training, made simple");
    expect(JSON.stringify(res.body)).not.toMatch(/registrations are open/);
    expect(hero.imageUrl).toMatch(/^\/public-media\//);
    for (const k of ["home", "about", "contact"]) expect((await request(app).get(`/api/public/pages/${k}`)).status).toBe(200);
    expect((await request(app).get("/api/public/pages/secret")).status).toBe(400);
  });

  test("P3 news: 3 items (NW001 to NW003), no Draft, Archived or expired", async () => {
    const res = await request(app).get("/api/public/news");
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((n) => n._id).sort()).toEqual(["NW001", "NW002", "NW003"]);
    expect(res.body.data.total).toBe(3);
  });

  test("P3 category filter and pagination", async () => {
    const ev = await request(app).get("/api/public/news?category=Event");
    expect(ev.body.data.items.map((n) => n._id)).toEqual(["NW003"]);
    const p = await request(app).get("/api/public/news?limit=2&page=2");
    expect(p.body.data.items).toHaveLength(1);
    expect((await request(app).get("/api/public/news?limit=500")).status).toBe(400);
  });

  test("P4 detail: 404 for Draft, Archived and expired (S62); 200 for Published", async () => {
    expect((await request(app).get("/api/public/news/NW001")).body.data.body).toMatch(/All OJT work/);
    for (const id of ["NW004", "NW005", "NW006", "NW999"]) expect((await request(app).get(`/api/public/news/${id}`)).status).toBe(404);
    expect((await request(app).get("/api/public/news/abc")).status).toBe(400);
  });

  test("P5 FAQs: 6 Published, ordered by category then displayOrder", async () => {
    const res = await request(app).get("/api/public/faqs");
    expect(res.body.data).toHaveLength(6);
    const cats = res.body.data.map((f) => f.category);
    expect(cats).toEqual([...cats].sort());
    expect(res.body.data.map((f) => f._id)).not.toContain("FQ007");
    expect(res.body.data.map((f) => f._id)).not.toContain("FQ008");
  });

  test("P6 stories: 2 Published, consent flag not returned", async () => {
    const res = await request(app).get("/api/public/success-stories");
    expect(res.body.data.map((s) => s._id)).toEqual(["SS001", "SS002"]);
    expect(res.body.data[0].photoUrl).toMatch(/^\/public-media\//);
    expect(keysDeep(res.body)).not.toContain("consentConfirmed");
  });

  test("P7 partners: 3 visible; PT004 hidden (Suspended company C008), PT005 Draft (TC-W17, S66)", async () => {
    let res = await request(app).get("/api/public/partners");
    expect(res.body.data.map((p) => p._id)).toEqual(["PT001", "PT002", "PT003"]);
    mockDb.companies.find((c) => c._id === "C008").approvalStatus = "Approved";
    res = await request(app).get("/api/public/partners");
    expect(res.body.data.map((p) => p._id)).toEqual(["PT001", "PT002", "PT003", "PT004"]);
    mockDb.companies.find((c) => c._id === "C001").approvalStatus = "Suspended";
    res = await request(app).get("/api/public/partners");
    expect(res.body.data.map((p) => p._id)).not.toContain("PT001");
  });

  test("no internal field appears in any public response (WM4)", async () => {
    for (const url of ["/site", "/pages/home", "/news", "/news/NW001", "/faqs", "/success-stories", "/partners"]) {
      const res = await request(app).get(`/api/public${url}`);
      expect(res.status).toBe(200);
      const found = [...keysDeep(res.body.data)].filter((k) => FORBIDDEN.includes(k));
      expect(found).toEqual([]);
    }
  });

  test("TC-W13 expiry: a news item expired yesterday disappears", async () => {
    const n = mockDb.newsitems.find((x) => x._id === "NW001");
    n.expiresOn = "2000-01-01";
    const res = await request(app).get("/api/public/news");
    expect(res.body.data.items.map((i) => i._id)).not.toContain("NW001");
  });

  test("a Draft FAQ is not public even when it is the only change (R21)", async () => {
    mockDb.faqs.forEach((f) => { f.status = "Draft"; });
    expect((await request(app).get("/api/public/faqs")).body.data).toEqual([]);
  });
});

describe("Contact form P8 (S58 to S60, TC-W09 to TC-W11, TC-W07)", () => {
  const valid = { name: "Mr. Kulkarni", email: "Parent@Example.com", phone: "9876543210", subject: "OJT dates", message: "When do registrations begin?" };

  test("valid message: 201, stored as New, email lower-cased, ipHash stored, every Administrator notified", async () => {
    const app = makeApp();
    const before = mockDb.contactmessages.length;
    const res = await request(app).post("/api/public/contact").send(valid);
    expect(res.status).toBe(201);
    expect(mockDb.contactmessages).toHaveLength(before + 1);
    const saved = mockDb.contactmessages[mockDb.contactmessages.length - 1];
    expect(saved.status).toBe("New");
    expect(saved.email).toBe("parent@example.com");
    expect(saved.ipHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(saved)).not.toMatch(/127\.0\.0\.1|::1/);
    const admins = mockDb.users.filter((u) => u.role === "Administrator" && u.status === "Active");
    expect(admins.length).toBeGreaterThan(0);
    expect(mockNotifications.map((n) => n.userId).sort()).toEqual(admins.map((a) => a._id).sort());
  });

  test("honeypot filled: normal success, nothing stored, nobody notified (S59)", async () => {
    const app = makeApp();
    const before = mockDb.contactmessages.length;
    const res = await request(app).post("/api/public/contact").send({ ...valid, website: "http://spam.example" });
    expect(res.status).toBe(201);
    expect(mockDb.contactmessages).toHaveLength(before);
    expect(mockNotifications).toHaveLength(0);
  });

  test.each([
    ["empty message", { message: "" }],
    ["short message", { message: "Short" }],
    ["bad email", { email: "bad-email" }],
    ["5000 characters", { message: "x".repeat(5000) }],
    ["NoSQL object as email", { email: { $ne: "" } }],
    ["NoSQL object as message", { message: { $gt: "" } }],
    ["bad phone", { phone: "abc" }],
    ["unknown field", { role: "Administrator" }],
    ["tags only", { message: "<b></b><i></i><u></u><s></s><b></b>" }],
  ])("400 and nothing stored: %s", async (label, patch) => {
    const app = makeApp();
    const before = mockDb.contactmessages.length;
    const res = await request(app).post("/api/public/contact").send({ ...valid, ...patch });
    expect(res.status).toBe(400);
    expect(mockDb.contactmessages).toHaveLength(before);
  });

  test("script tags are stripped before saving (S56, TC-W07)", async () => {
    const app = makeApp();
    const res = await request(app).post("/api/public/contact").send({ ...valid, message: 'Hello <script>alert(1)</script>team, please <img src=x onerror=alert(1)> reply soon' });
    expect(res.status).toBe(201);
    const saved = mockDb.contactmessages[mockDb.contactmessages.length - 1];
    expect(saved.message).not.toMatch(/<|script|onerror/i);
    expect(saved.message).toMatch(/Hello/);
  });

  test("sixth submission in one hour from one IP gets 429 (TC-W10)", async () => {
    const app = makeApp();
    const codes = [];
    for (let i = 0; i < 6; i++) codes.push((await request(app).post("/api/public/contact").send(valid)).status);
    expect(codes).toEqual([201, 201, 201, 201, 201, 429]);
  });
});

describe("Public GET rate limit (R24)", () => {
  test("121st request in a minute returns 429", async () => {
    const app = makeApp();
    let last;
    for (let i = 0; i < 121; i++) last = await request(app).get("/api/public/faqs");
    expect(last.status).toBe(429);
    expect(last.body.code).toBe("TOO_MANY_REQUESTS");
  });
});
