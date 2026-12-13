// Step 2 tests (W2 to W7): site settings and page content. No database needed:
// models are replaced by a small in-memory fake that is filled with the real Atlas test data.
// Covers TC-W02, TC-W03, TC-W04, TC-W18, S51, S52, S53, S55, S67, R25, R26, WM5.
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

const mockDb = { pagecontents: [], sitesettings: [], mediafiles: [] };
const mockAudit = [];

jest.mock("../src/middleware/authenticate", () => ({
  // same contract as the real middleware: no token -> 401, otherwise req.user is set
  authenticate: (req, res, next) => {
    const role = req.headers["x-test-role"];
    if (!role) return res.status(401).json({ success: false, data: null, message: "Not logged in", code: "UNAUTHORIZED" });
    req.user = { id: req.headers["x-test-user"] || "U001", role };
    return next();
  },
}));

jest.mock("../src/utils/auditLog", () => ({
  auditLog: jest.fn(async (...args) => { mockAudit.push(args); }),
}));

jest.mock("../src/models", () => {
  const clone = (x) => (x === null || x === undefined ? x : JSON.parse(JSON.stringify(x), (k, v) => v));
  const setPath = (obj, dotted, value) => {
    const parts = dotted.split(".");
    let o = obj;
    parts.slice(0, -1).forEach((p) => { o[p] = o[p] || {}; o = o[p]; });
    o[parts[parts.length - 1]] = value;
  };
  const lean = (fn) => ({ lean: async () => fn() });
  const matches = (doc, filter) => Object.entries(filter).every(([k, v]) => {
    if (v && typeof v === "object" && v.$in) return v.$in.includes(doc[k]);
    return doc[k] === v;
  });
  const collection = (name) => ({
    find: (filter = {}) => lean(() => mockDb[name].filter((d) => matches(d, filter)).map(clone)),
    findOne: (filter) => lean(() => clone(mockDb[name].find((d) => matches(d, filter)) || null)),
    findById: (id) => lean(() => clone(mockDb[name].find((d) => d._id === id) || null)),
    findOneAndUpdate: (filter, update) => lean(() => {
      const doc = mockDb[name].find((d) => matches(d, filter));
      if (!doc) return null;
      Object.entries(update.$set).forEach(([k, v]) => setPath(doc, k, clone(v)));
      return clone(doc);
    }),
  });
  return { PageContent: collection("pagecontents"), SiteSetting: collection("sitesettings"), MediaFile: collection("mediafiles") };
});

const routes = require("../src/routes/admin-website.routes");
const { errorHandler } = require("../src/middleware/errorHandler");

const app = express();
app.use(express.json());
app.use("/api", routes);
app.use(errorHandler);

const as = (role) => ({ "x-test-role": role });
const ADMIN = as("Administrator");
const page = (key) => mockDb.pagecontents.find((p) => p.pageKey === key);

beforeEach(() => {
  mockDb.pagecontents = JSON.parse(JSON.stringify(seed("pagecontents")));
  mockDb.sitesettings = JSON.parse(JSON.stringify(seed("sitesettings")));
  mockDb.mediafiles = JSON.parse(JSON.stringify(seed("mediafiles")));
  mockAudit.length = 0;
});

const draftBody = (version, extra = {}) => ({
  version,
  sections: [{ key: "hero", title: "New hero", body: "New body", imageMediaId: "MF002", ...extra }],
});

describe("access control (S55, TC-W06)", () => {
  const calls = [
    ["get", "/api/admin/website/site"],
    ["put", "/api/admin/website/site"],
    ["get", "/api/admin/website/pages"],
    ["put", "/api/admin/website/pages/home"],
    ["patch", "/api/admin/website/pages/home/publish"],
    ["post", "/api/admin/website/pages/home/rollback"],
  ];
  it.each(calls)("%s %s without token returns 401", async (m, p) => {
    expect((await request(app)[m](p)).status).toBe(401);
  });
  it.each(["Student", "CompanyCoordinator", "Faculty", "CollegeCoordinator"])("role %s gets 403", async (role) => {
    for (const [m, p] of calls) {
      const res = await request(app)[m](p).set(as(role)).send({});
      expect(res.status).toBe(403);
    }
  });
});

describe("W2, W3 site settings", () => {
  it("GET returns the site document", async () => {
    const res = await request(app).get("/api/admin/website/site").set(ADMIN);
    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe("site");
    expect(res.body.data.collegeName).toBe("Abeda Inamdar Senior College");
  });

  it("PUT updates fields, strips HTML, keeps other fields, writes an audit row", async () => {
    const res = await request(app).put("/api/admin/website/site").set(ADMIN)
      .send({ tagline: "BCA <b>OJT</b><script>alert(1)</script>", phone: "+91 20 1111 2222", socialLinks: { facebook: "https://facebook.com/aisc" } });
    expect(res.status).toBe(200);
    expect(res.body.data.tagline).toBe("BCA OJT");
    expect(res.body.data.phone).toBe("+91 20 1111 2222");
    expect(res.body.data.socialLinks).toEqual({ facebook: "https://facebook.com/aisc", instagram: "", linkedin: "", youtube: "" });
    expect(res.body.data.collegeName).toBe("Abeda Inamdar Senior College");
    expect(res.body.data.updatedByUserId).toBe("U001");
    expect(mockAudit).toHaveLength(1);
    expect(mockAudit[0].slice(0, 5)).toEqual(["U001", "website.site.update", "sitesettings", "site", expect.any(Object)]);
  });

  it("rejects unknown fields, bad email, bad url (400)", async () => {
    const send = (body) => request(app).put("/api/admin/website/site").set(ADMIN).send(body);
    expect((await send({ hacker: 1 })).status).toBe(400);
    expect((await send({ email: "nope" })).status).toBe(400);
    expect((await send({ mapUrl: "javascript:alert(1)" })).status).toBe(400);
    expect((await send({})).status).toBe(400);
    expect(mockAudit).toHaveLength(0);
  });

  it("rejects a logo that is not in mediafiles and a college name made only of tags", async () => {
    const a = await request(app).put("/api/admin/website/site").set(ADMIN).send({ logoMediaId: "MF999" });
    expect(a.status).toBe(400);
    expect(a.body.code).toBe("MEDIA_NOT_FOUND");
    const b = await request(app).put("/api/admin/website/site").set(ADMIN).send({ collegeName: "<b></b>" });
    expect(b.status).toBe(400);
  });
});

describe("W4 list pages", () => {
  it("returns home, about, contact with published, draft, previous and version", async () => {
    const res = await request(app).get("/api/admin/website/pages").set(ADMIN);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p) => p.pageKey)).toEqual(["home", "about", "contact"]);
    expect(res.body.data[0].draft).not.toBeNull();
    expect(res.body.data[1].previous).not.toBeNull();
    expect(res.body.data[0].version).toBe(2);
  });
});

describe("W5 save draft (S51, TC-W02, S67, TC-W18)", () => {
  it("saves a draft, bumps the version and leaves the published text unchanged", async () => {
    const before = JSON.parse(JSON.stringify(page("contact").published));
    const res = await request(app).put("/api/admin/website/pages/contact").set(ADMIN).send({
      version: 1, sections: [{ key: "intro", title: "Hello <i>team</i>", body: "Line one\n\nLine two", imageMediaId: null }],
    });
    expect(res.status).toBe(200);
    expect(res.body.data.version).toBe(2);
    expect(res.body.data.draft.sections.map((s) => s.key)).toEqual(["intro", "officeHours"]);
    expect(res.body.data.draft.sections[0].title).toBe("Hello team");
    expect(res.body.data.draft.sections[1].body).toBe("Monday to Friday, 10:00 AM to 4:00 PM.");
    expect(page("contact").published).toEqual(before);
    expect(mockAudit[0][1]).toBe("website.page.save-draft");
  });

  it("strips script tags and image onerror from text (S56)", async () => {
    const res = await request(app).put("/api/admin/website/pages/home").set(ADMIN).send(
      draftBody(2, { title: "<script>alert(1)</script>Safe", body: '<img src=x onerror="alert(1)">Body' }));
    expect(res.status).toBe(200);
    const hero = res.body.data.draft.sections.find((s) => s.key === "hero");
    expect(hero.title).toBe("Safe");
    expect(hero.body).toBe("Body");
  });

  it("returns 409 for a stale version and changes nothing", async () => {
    const res = await request(app).put("/api/admin/website/pages/home").set(ADMIN).send(draftBody(1));
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Content changed, reload");
    expect(page("home").version).toBe(2);
    expect(mockAudit).toHaveLength(0);
  });

  it("two admins saving from the same version: first 200, second 409 (S67)", async () => {
    const first = await request(app).put("/api/admin/website/pages/about").set(ADMIN).send(draftBody(3, { key: "intro" }));
    const second = await request(app).put("/api/admin/website/pages/about").set(as("Administrator")).send(draftBody(3, { key: "intro", title: "Other" }));
    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect(page("about").draft.sections[0].title).toBe("New hero");
  });

  it("rejects unknown section keys, duplicate keys, unknown image, unknown page, missing version (400)", async () => {
    const put = (p, b) => request(app).put(`/api/admin/website/pages/${p}`).set(ADMIN).send(b);
    expect((await put("home", draftBody(2, { key: "banner" }))).status).toBe(400);
    expect((await put("home", { version: 2, sections: [draftBody(2).sections[0], draftBody(2).sections[0]] })).status).toBe(400);
    const img = await put("home", draftBody(2, { imageMediaId: "MF404" }));
    expect(img.status).toBe(400);
    expect(img.body.code).toBe("MEDIA_NOT_FOUND");
    expect((await put("blog", draftBody(1))).status).toBe(400);
    expect((await put("home", { sections: draftBody(2).sections })).status).toBe(400);
    expect((await put("home", { ...draftBody(2), extra: true })).status).toBe(400);
    expect(mockAudit).toHaveLength(0);
  });
});

describe("W6 publish (S52, TC-W03, R25)", () => {
  it("publishes the draft: old published becomes previous, version + 1, audit has before and after", async () => {
    const oldPublished = JSON.parse(JSON.stringify(page("home").published.sections));
    const oldDraft = JSON.parse(JSON.stringify(page("home").draft.sections));
    const res = await request(app).patch("/api/admin/website/pages/home/publish").set(ADMIN).send({ version: 2 });
    expect(res.status).toBe(200);
    expect(res.body.data.version).toBe(3);
    expect(res.body.data.draft).toBeNull();
    expect(res.body.data.published.sections).toEqual(oldDraft);
    expect(res.body.data.previous.sections).toEqual(oldPublished);
    expect(res.body.data.published.publishedByUserId).toBe("U001");
    const [actor, action, entity, entityId, before, after] = mockAudit[0];
    expect([actor, action, entity, entityId]).toEqual(["U001", "website.page.publish", "pagecontents", "PC001"]);
    expect(before.version).toBe(2);
    expect(after.version).toBe(3);
  });

  it("returns 400 when there is no draft, 409 for a stale version", async () => {
    const none = await request(app).patch("/api/admin/website/pages/contact/publish").set(ADMIN).send({ version: 1 });
    expect(none.status).toBe(400);
    expect(none.body.code).toBe("NO_DRAFT");
    const stale = await request(app).patch("/api/admin/website/pages/home/publish").set(ADMIN).send({ version: 1 });
    expect(stale.status).toBe(409);
  });

  it("save draft then publish works end to end (S51 then S52)", async () => {
    const saved = await request(app).put("/api/admin/website/pages/contact").set(ADMIN).send({
      version: 1, sections: [{ key: "intro", title: "Contact us", body: "Write to us.", imageMediaId: null }],
    });
    const pub = await request(app).patch("/api/admin/website/pages/contact/publish").set(ADMIN).send({ version: saved.body.data.version });
    expect(pub.status).toBe(200);
    expect(pub.body.data.published.sections[0].title).toBe("Contact us");
    expect(pub.body.data.version).toBe(3);
  });
});

describe("W7 rollback (S53, TC-W04, R26)", () => {
  it("restores the previous version; a second rollback swaps back", async () => {
    const aboutBefore = JSON.parse(JSON.stringify(page("about")));
    const one = await request(app).post("/api/admin/website/pages/about/rollback").set(ADMIN).send({ version: 3 });
    expect(one.status).toBe(200);
    expect(one.body.data.version).toBe(4);
    expect(one.body.data.published.sections).toEqual(aboutBefore.previous.sections);
    expect(one.body.data.previous.sections).toEqual(aboutBefore.published.sections);

    const two = await request(app).post("/api/admin/website/pages/about/rollback").set(ADMIN).send({ version: 4 });
    expect(two.status).toBe(200);
    expect(two.body.data.version).toBe(5);
    expect(two.body.data.published.sections).toEqual(aboutBefore.published.sections);
    expect(mockAudit.map((a) => a[1])).toEqual(["website.page.rollback", "website.page.rollback"]);
  });

  it("returns 409 when there is no previous version or the version is stale", async () => {
    const none = await request(app).post("/api/admin/website/pages/contact/rollback").set(ADMIN).send({ version: 1 });
    expect(none.status).toBe(409);
    expect(none.body.code).toBe("NO_PREVIOUS");
    const stale = await request(app).post("/api/admin/website/pages/about/rollback").set(ADMIN).send({ version: 1 });
    expect(stale.status).toBe(409);
  });
});
