// Step 1 (foundation) tests. No database needed: they check helpers, models and the JSON test data.
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { EJSON } = require("bson");
const sanitizeText = require("../src/utils/sanitizeText");
const { WEB_SECTIONS, PAGE_KEYS, isValidSectionKey } = require("../src/constants/webSections");
const ST = require("../src/constants/statuses");
const models = require("../src/models");

const dataDir = path.join(__dirname, "..", "..", "database", "atlas-data");
const read = (f) => EJSON.deserialize(JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8")));
const load = (n) => read(fs.readdirSync(dataDir).find((f) => f.endsWith(`_${n}.json`)));

describe("sanitizeText (WM1, R22, S56)", () => {
  it("removes script tags and their content", () => {
    expect(sanitizeText("Hello <script>alert(1)</script>world")).toBe("Hello world");
  });
  it("removes image tags with onerror", () => {
    expect(sanitizeText('<img src=x onerror="alert(1)">Text')).toBe("Text");
  });
  it("keeps paragraphs and plain symbols", () => {
    expect(sanitizeText("A & B\n\n\n\nSecond < 5")).toBe("A & B\n\nSecond < 5");
  });
  it("trims and enforces max length", () => {
    expect(sanitizeText("   abcdef   ", 3)).toBe("abc");
    expect(sanitizeText(null)).toBe("");
  });
});

describe("constants", () => {
  it("has fixed section keys per page", () => {
    expect(PAGE_KEYS).toEqual(["home", "about", "contact"]);
    expect(WEB_SECTIONS.home).toEqual(["hero", "highlights", "process"]);
    expect(isValidSectionKey("contact", "officeHours")).toBe(true);
    expect(isValidSectionKey("home", "hacker")).toBe(false);
  });
  it("has website status constants", () => {
    expect(Object.values(ST.WEB)).toEqual(["Draft", "Published", "Archived"]);
    expect(Object.values(ST.MSG)).toEqual(["New", "Read", "Replied", "Closed"]);
    expect(Object.values(ST.NEWS_CATEGORY)).toEqual(["News", "Event", "Notice"]);
    expect(Object.values(ST.FAQ_CATEGORY)).toEqual(["General", "Student", "Company"]);
  });
});

describe("website models (M25)", () => {
  const expected = {
    SiteSetting: "sitesettings", PageContent: "pagecontents", NewsItem: "newsitems", Faq: "faqs",
    SuccessStory: "successstories", PartnerCompany: "partnercompanies", ContactMessage: "contactmessages", MediaFile: "mediafiles",
  };
  it.each(Object.entries(expected))("%s uses collection %s and a string _id", (name, collection) => {
    expect(models[name]).toBeDefined();
    expect(mongoose.model(name).collection.name).toBe(collection);
    expect(mongoose.model(name).schema.path("_id").instance).toBe("String");
  });
  it("rejects a bad contact message", () => {
    const err = new models.ContactMessage({ _id: "CM999", name: "T", email: "x", subject: "Hi", message: "Short" }).validateSync();
    expect(err.errors.name).toBeDefined();
    expect(err.errors.subject).toBeDefined();
    expect(err.errors.message).toBeDefined();
  });
  it("accepts a valid page content document", () => {
    const doc = new models.PageContent(load("pagecontents")[0]);
    expect(doc.validateSync()).toBeUndefined();
  });
});

describe("website test data (Atlas update)", () => {
  const counts = { mediafiles: 6, sitesettings: 1, pagecontents: 3, newsitems: 6, faqs: 8, successstories: 4, partnercompanies: 5, contactmessages: 5 };
  it.each(Object.entries(counts))("%s has %i documents", (name, n) => {
    expect(load(name)).toHaveLength(n);
  });
  it("has 24 counters including the 7 new prefixes", () => {
    const c = read("18_counters.json");
    expect(c).toHaveLength(24);
    const byId = Object.fromEntries(c.map((x) => [x._id, x]));
    expect(byId.newsitems).toMatchObject({ prefix: "NW", pad: 3, seq: 6 });
    expect(byId.mediafiles).toMatchObject({ prefix: "MF", seq: 6 });
    expect(byId.contactmessages).toMatchObject({ prefix: "CM", seq: 5 });
  });
  it("totals 336 documents", () => {
    const total = fs.readdirSync(dataDir).filter((f) => f.endsWith(".json")).reduce((a, f) => a + read(f).length, 0);
    expect(total).toBe(336);
  });
  it("public counts match Blueprint 10.4b (on 2026-12-12)", () => {
    const today = "2026-12-12";
    const news = load("newsitems").filter((n) => n.status === "Published" && (!n.expiresOn || n.expiresOn >= today));
    expect(news.map((n) => n._id)).toEqual(["NW001", "NW002", "NW003"]);
    expect(load("faqs").filter((f) => f.status === "Published")).toHaveLength(6);
    expect(load("successstories").filter((s) => s.status === "Published" && s.consentConfirmed)).toHaveLength(2);
    const approved = new Set(load("companies").filter((c) => c.approvalStatus === "Approved").map((c) => c._id));
    const partners = load("partnercompanies").filter((p) => p.status === "Published" && (!p.companyId || approved.has(p.companyId)));
    expect(partners.map((p) => p._id)).toEqual(["PT001", "PT002", "PT003"]);
    expect(load("contactmessages").filter((m) => m.status === "New")).toHaveLength(2);
  });
  it("has no missing media ids and image files exist with the right size", () => {
    const media = load("mediafiles");
    const ids = new Set(media.map((m) => m._id));
    const used = [];
    used.push(load("sitesettings")[0].logoMediaId);
    load("pagecontents").forEach((p) => ["published", "draft", "previous"].forEach((k) => p[k] && p[k].sections.forEach((s) => used.push(s.imageMediaId))));
    load("newsitems").forEach((n) => used.push(n.coverMediaId));
    load("successstories").forEach((s) => used.push(s.photoMediaId));
    expect(used.filter((id) => id && !ids.has(id))).toEqual([]);
    const dir = path.join(__dirname, "..", "public-media");
    media.forEach((m) => expect(fs.statSync(path.join(dir, m.fileName)).size).toBe(m.sizeBytes));
  });
});
