// Run on the *_test database only. Needs the website data from the Atlas website update (SS001-SS004, MF001-MF006, counters).
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { loadEnv } = require("../src/config/env");
const generateToken = require("../src/utils/generateToken");
const { ROLES } = require("../src/constants/roles");

const tokenFor = (userId, role) => generateToken({ _id: userId, role }, loadEnv().jwtSecret, "1h");
const BASE = "/api/admin/website/stories";

describe("Website: Success Stories (Step 4, W13-W17)", () => {
  let admin, coordinator, student, company;
  const createdIds = [];
  const savedCounters = {};

  const col = (name) => mongoose.connection.collection(name);
  const api = (method, url, token) => {
    const r = request(app)[method](url);
    return token ? r.set("Authorization", `Bearer ${token}`) : r;
  };
  const body = (over = {}) => ({
    studentName: "Test Student", department: "BCA", batchYear: "2026", companyName: "Test Co Pvt Ltd",
    quote: "A long enough quote written by the test.", photoMediaId: "MF005", ...over,
  });
  async function makeStory(over) {
    const res = await api("post", BASE, admin).send(body(over));
    expect(res.status).toBe(201);
    createdIds.push(res.body.data.id);
    return res.body.data;
  }
  const status = (id, action, token = admin) => api("patch", `${BASE}/${id}/status`, token).send({ action });

  beforeAll(async () => {
    await mongoose.connect(loadEnv().mongoUri, { serverSelectionTimeoutMS: 10000 });
    if (!mongoose.connection.name.endsWith("_test")) {
      throw new Error(`Refusing to run: database "${mongoose.connection.name}" does not end with _test`);
    }
    admin = tokenFor("U001", ROLES.ADMIN);
    coordinator = tokenFor("U003", ROLES.COORDINATOR);
    student = tokenFor("U019", ROLES.STUDENT);
    company = tokenFor("U010", ROLES.COMPANY);
    for (const id of ["successstories", "auditlogs"]) savedCounters[id] = (await col("counters").findOne({ _id: id })).seq;
  });

  afterAll(async () => {
    await col("successstories").deleteMany({ _id: { $in: createdIds } });
    await col("auditlogs").deleteMany({ entityId: { $in: createdIds } });
    for (const [id, seq] of Object.entries(savedCounters)) await col("counters").updateOne({ _id: id }, { $set: { seq } });
    await mongoose.connection.close();
  });

  describe("access (S55, TC-W06)", () => {
    test("401 without a token on all 5 routes", async () => {
      expect((await api("get", BASE)).status).toBe(401);
      expect((await api("post", BASE).send(body())).status).toBe(401);
      expect((await api("put", `${BASE}/SS001`).send({ quote: "Some new quote text" })).status).toBe(401);
      expect((await api("patch", `${BASE}/SS001/status`).send({ action: "archive" })).status).toBe(401);
      expect((await api("delete", `${BASE}/SS003`)).status).toBe(401);
    });

    test("403 for Student, Company and College Coordinator", async () => {
      for (const token of [student, company, coordinator]) {
        expect((await api("get", BASE, token)).status).toBe(403);
        expect((await api("post", BASE, token).send(body())).status).toBe(403);
        expect((await api("put", `${BASE}/SS001`, token).send({ quote: "Some new quote text" })).status).toBe(403);
        expect((await status("SS001", "archive", token)).status).toBe(403);
        expect((await api("delete", `${BASE}/SS003`, token)).status).toBe(403);
      }
    });
  });

  describe("W13 list", () => {
    test("admin sees every status, with consent flag and photo url", async () => {
      const res = await api("get", `${BASE}?limit=100`, admin);
      expect(res.status).toBe(200);
      const items = res.body.data.items;
      const byId = Object.fromEntries(items.map((s) => [s.id, s]));
      expect(byId.SS001).toMatchObject({ status: "Published", consentConfirmed: true, photoUrl: "/public-media/e5a7c3d9f214.png" });
      expect(byId.SS003).toMatchObject({ status: "Draft", consentConfirmed: false });
      expect(byId.SS004.status).toBe("Archived");
    });

    test("filter by status and pagination", async () => {
      const published = await api("get", `${BASE}?status=Published&limit=100`, admin);
      expect(published.body.data.items.length).toBeGreaterThanOrEqual(2);
      expect(published.body.data.items.every((s) => s.status === "Published")).toBe(true);
      const one = await api("get", `${BASE}?limit=1&page=2`, admin);
      expect(one.body.data.items).toHaveLength(1);
      expect(one.body.data.total).toBeGreaterThanOrEqual(4);
      expect(one.body.data.page).toBe(2);
    });

    test("invalid filter or unknown query field is 400", async () => {
      expect((await api("get", `${BASE}?status=Live`, admin)).status).toBe(400);
      expect((await api("get", `${BASE}?foo=1`, admin)).status).toBe(400);
      expect((await api("get", `${BASE}?limit=500`, admin)).status).toBe(400);
    });
  });

  describe("W14 create", () => {
    test("creates a Draft with a new SS id, no consent by default, and writes an audit row (R25, R28)", async () => {
      const story = await makeStory();
      expect(story).toMatchObject({ status: "Draft", consentConfirmed: false, publishedOn: null, createdByUserId: "U001", photoUrl: "/public-media/e5a7c3d9f214.png" });
      expect(story.id).toMatch(/^SS\d{3,}$/);
      const row = await col("auditlogs").findOne({ action: "website.story.create", entityId: story.id });
      expect(row).toMatchObject({ actorUserId: "U001", entity: "successstories", before: null });
      expect(row.after.quote).toBe(story.quote);
    });

    test("HTML is stripped, never stored (S56, R22)", async () => {
      const story = await makeStory({
        studentName: "<b>Ravi</b> Patil",
        quote: "Great <script>alert(1)</script> experience at the company <img src=x onerror=alert(1)>",
      });
      expect(story.studentName).toBe("Ravi Patil");
      expect(story.quote).toBe("Great experience at the company");
      const stored = await col("successstories").findOne({ _id: story.id });
      expect(JSON.stringify(stored)).not.toMatch(/[<>]|alert/);
    });

    test("validation errors are 400 and nothing is created", async () => {
      const before = await col("successstories").countDocuments();
      const bad = [
        body({ studentName: "" }),
        body({ studentName: "x" }),
        body({ studentName: { $ne: "" } }),
        body({ studentName: "<script>alert(1)</script>" }),
        body({ batchYear: "26" }),
        body({ quote: "short" }),
        body({ quote: "q".repeat(501) }),
        body({ displayOrder: -1 }),
        body({ consentConfirmed: "maybe" }),
        body({ status: "Published" }),
        body({ createdByUserId: "U002" }),
      ];
      for (const payload of bad) expect((await api("post", BASE, admin).send(payload)).status).toBe(400);
      const missing = body();
      delete missing.studentName;
      expect((await api("post", BASE, admin).send(missing)).status).toBe(400);
      expect(await col("successstories").countDocuments()).toBe(before);
    });

    test("photo must exist in the media library", async () => {
      const res = await api("post", BASE, admin).send(body({ photoMediaId: "MF999" }));
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("MEDIA_NOT_FOUND");
    });

    test("photo is optional", async () => {
      const story = await makeStory({ photoMediaId: null });
      expect(story.photoUrl).toBeNull();
    });
  });

  describe("W15 update", () => {
    test("edits fields and records before and after in the audit log", async () => {
      const story = await makeStory();
      const res = await api("put", `${BASE}/${story.id}`, admin).send({ quote: "A different quote text for the update test.", displayOrder: 9 });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ quote: "A different quote text for the update test.", displayOrder: 9, status: "Draft" });
      const row = await col("auditlogs").findOne({ action: "website.story.update", entityId: story.id });
      expect(row.before.quote).toBe(story.quote);
      expect(row.after.quote).toBe("A different quote text for the update test.");
    });

    test("sanitizes text on update", async () => {
      const story = await makeStory();
      const res = await api("put", `${BASE}/${story.id}`, admin).send({ quote: "Updated <script>alert(1)</script> quote text here" });
      expect(res.body.data.quote).toBe("Updated quote text here");
    });

    test("400 for empty body, unknown fields (status cannot be changed here), bad ids; 404 for unknown story", async () => {
      const story = await makeStory();
      expect((await api("put", `${BASE}/${story.id}`, admin).send({})).status).toBe(400);
      expect((await api("put", `${BASE}/${story.id}`, admin).send({ status: "Published" })).status).toBe(400);
      expect((await api("put", `${BASE}/${story.id}`, admin).send({ photoMediaId: "MF999" })).status).toBe(400);
      expect((await api("put", `${BASE}/not-an-id`, admin).send({ quote: "Some new quote text" })).status).toBe(400);
      expect((await api("put", `${BASE}/SS999`, admin).send({ quote: "Some new quote text" })).status).toBe(404);
    });

    test("consent cannot be removed while the story is Published (R27)", async () => {
      const story = await makeStory({ consentConfirmed: true });
      expect((await status(story.id, "publish")).status).toBe(200);
      const res = await api("put", `${BASE}/${story.id}`, admin).send({ consentConfirmed: false });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("CONSENT_REQUIRED");
      expect((await col("successstories").findOne({ _id: story.id })).consentConfirmed).toBe(true);
    });
  });

  describe("W16 status (S63, R27, R28)", () => {
    test("publish without consent is 400, with consent it works (S63)", async () => {
      const story = await makeStory();
      const blocked = await status(story.id, "publish");
      expect(blocked.status).toBe(400);
      expect(blocked.body.message).toMatch(/consent/i);
      expect((await col("successstories").findOne({ _id: story.id })).status).toBe("Draft");

      expect((await api("put", `${BASE}/${story.id}`, admin).send({ consentConfirmed: true })).status).toBe(200);
      const res = await status(story.id, "publish");
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe("Published");
      expect(res.body.data.publishedOn).not.toBeNull();
      expect(await col("auditlogs").findOne({ action: "website.story.publish", entityId: story.id })).not.toBeNull();
    });

    test("seeded SS003 (no consent) cannot be published and stays Draft", async () => {
      const res = await status("SS003", "publish");
      expect(res.status).toBe(400);
      expect((await col("successstories").findOne({ _id: "SS003" })).status).toBe("Draft");
    });

    test("publish twice is 409, archive, archive twice is 409, republish works", async () => {
      const story = await makeStory({ consentConfirmed: true });
      expect((await status(story.id, "publish")).status).toBe(200);
      const again = await status(story.id, "publish");
      expect(again.status).toBe(409);
      expect(again.body.code).toBe("ALREADY_PUBLISHED");

      const archived = await status(story.id, "archive");
      expect(archived.status).toBe(200);
      expect(archived.body.data.status).toBe("Archived");
      const twice = await status(story.id, "archive");
      expect(twice.status).toBe(409);
      expect(twice.body.code).toBe("INVALID_STATUS");
      expect(await col("auditlogs").findOne({ action: "website.story.archive", entityId: story.id })).not.toBeNull();

      expect((await status(story.id, "publish")).status).toBe(200);
    });

    test("a Draft cannot be archived", async () => {
      const story = await makeStory();
      expect((await status(story.id, "archive")).status).toBe(409);
    });

    test("a double click cannot publish twice: exactly one request wins", async () => {
      const story = await makeStory({ consentConfirmed: true });
      const results = await Promise.all([status(story.id, "publish"), status(story.id, "publish")]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await col("auditlogs").countDocuments({ action: "website.story.publish", entityId: story.id })).toBe(1);
    });

    test("bad action is 400, unknown story is 404", async () => {
      expect((await status("SS001", "delete")).status).toBe(400);
      expect((await api("patch", `${BASE}/SS001/status`, admin).send({})).status).toBe(400);
      expect((await status("SS999", "publish")).status).toBe(404);
      expect((await status("SS999", "archive")).status).toBe(404);
    });
  });

  describe("W17 delete (S64, R27)", () => {
    test("Draft can be deleted and the audit row keeps the old document", async () => {
      const story = await makeStory();
      const res = await api("delete", `${BASE}/${story.id}`, admin);
      expect(res.status).toBe(200);
      expect(await col("successstories").findOne({ _id: story.id })).toBeNull();
      const row = await col("auditlogs").findOne({ action: "website.story.delete", entityId: story.id });
      expect(row.before.quote).toBe(story.quote);
      expect(row.after).toBeNull();
      expect((await api("delete", `${BASE}/${story.id}`, admin)).status).toBe(404);
    });

    test("Published and Archived stories are 409 and stay in the database", async () => {
      const story = await makeStory({ consentConfirmed: true });
      await status(story.id, "publish");
      const published = await api("delete", `${BASE}/${story.id}`, admin);
      expect(published.status).toBe(409);
      expect(published.body.code).toBe("NOT_DRAFT");
      await status(story.id, "archive");
      expect((await api("delete", `${BASE}/${story.id}`, admin)).status).toBe(409);
      expect(await col("successstories").findOne({ _id: story.id })).not.toBeNull();
      expect((await api("delete", `${BASE}/SS001`, admin)).status).toBe(409);
    });
  });
});
