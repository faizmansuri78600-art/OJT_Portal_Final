// Run on the *_test database only. Needs the website data from the Atlas website update (PT001-PT005, MF001-MF006, counters).
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { loadEnv } = require("../src/config/env");
const generateToken = require("../src/utils/generateToken");
const { ROLES } = require("../src/constants/roles");

const tokenFor = (userId, role) => generateToken({ _id: userId, role }, loadEnv().jwtSecret, "1h");
const BASE = "/api/admin/website/partners";

describe("Website: Partner Companies (Step 4, W18-W22)", () => {
  let admin, coordinator, student, company;
  const createdIds = [];
  const savedCounters = {};

  const col = (name) => mongoose.connection.collection(name);
  const api = (method, url, token) => {
    const r = request(app)[method](url);
    return token ? r.set("Authorization", `Bearer ${token}`) : r;
  };
  const body = (over = {}) => ({ name: "Test Partner Pvt Ltd", website: "https://test-partner.example.com", logoMediaId: "MF001", ...over });
  async function makePartner(over) {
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
    for (const id of ["partnercompanies", "auditlogs"]) savedCounters[id] = (await col("counters").findOne({ _id: id })).seq;
  });

  afterAll(async () => {
    await col("partnercompanies").deleteMany({ _id: { $in: createdIds } });
    await col("auditlogs").deleteMany({ entityId: { $in: createdIds } });
    for (const [id, seq] of Object.entries(savedCounters)) await col("counters").updateOne({ _id: id }, { $set: { seq } });
    await mongoose.connection.close();
  });

  describe("access (S55, TC-W06)", () => {
    test("401 without a token on all 5 routes", async () => {
      expect((await api("get", BASE)).status).toBe(401);
      expect((await api("post", BASE).send(body())).status).toBe(401);
      expect((await api("put", `${BASE}/PT001`).send({ name: "New name" })).status).toBe(401);
      expect((await api("patch", `${BASE}/PT001/status`).send({ action: "archive" })).status).toBe(401);
      expect((await api("delete", `${BASE}/PT005`)).status).toBe(401);
    });

    test("403 for Student, Company and College Coordinator", async () => {
      for (const token of [student, company, coordinator]) {
        expect((await api("get", BASE, token)).status).toBe(403);
        expect((await api("post", BASE, token).send(body())).status).toBe(403);
        expect((await api("put", `${BASE}/PT001`, token).send({ name: "New name" })).status).toBe(403);
        expect((await status("PT001", "archive", token)).status).toBe(403);
        expect((await api("delete", `${BASE}/PT005`, token)).status).toBe(403);
      }
    });
  });

  describe("W18 list (S66)", () => {
    test("shows the approval status of the linked company and whether the logo is public", async () => {
      const res = await api("get", `${BASE}?limit=100`, admin);
      expect(res.status).toBe(200);
      const byId = Object.fromEntries(res.body.data.items.map((p) => [p.id, p]));
      expect(byId.PT001).toMatchObject({ status: "Published", companyId: "C001", companyApprovalStatus: "Approved", visibleOnPublicSite: true });
      expect(byId.PT004).toMatchObject({ status: "Published", companyId: "C008", companyApprovalStatus: "Suspended", visibleOnPublicSite: false });
      expect(byId.PT005).toMatchObject({ status: "Draft", visibleOnPublicSite: false });
    });

    test("filter by status, pagination, bad query is 400", async () => {
      const res = await api("get", `${BASE}?status=Draft&limit=100`, admin);
      expect(res.body.data.items.every((p) => p.status === "Draft")).toBe(true);
      expect((await api("get", `${BASE}?limit=1`, admin)).body.data.items).toHaveLength(1);
      expect((await api("get", `${BASE}?status=Live`, admin)).status).toBe(400);
    });
  });

  describe("W19 create", () => {
    test("creates a Draft, with audit row", async () => {
      const partner = await makePartner({ companyId: "C001" });
      expect(partner).toMatchObject({ status: "Draft", companyId: "C001", companyApprovalStatus: "Approved", visibleOnPublicSite: false, logoUrl: "/public-media/7f3a91c2b4d8.png", createdByUserId: "U001" });
      expect(partner.id).toMatch(/^PT\d{3,}$/);
      expect(await col("auditlogs").findOne({ action: "website.partner.create", entityId: partner.id })).toMatchObject({ actorUserId: "U001", before: null });
    });

    test("company link and logo are optional", async () => {
      const partner = await makePartner({ logoMediaId: null });
      expect(partner).toMatchObject({ companyId: null, company: null, companyApprovalStatus: null, logoUrl: null });
    });

    test("name is sanitized (S56)", async () => {
      const partner = await makePartner({ name: "<b>Safe</b> Name <script>alert(1)</script>" });
      expect(partner.name).toBe("Safe Name");
    });

    test("validation errors are 400 and nothing is created", async () => {
      const before = await col("partnercompanies").countDocuments();
      const bad = [
        body({ name: "" }),
        body({ name: { $ne: "" } }),
        body({ name: "<script>alert(1)</script>" }),
        body({ website: "javascript:alert(1)" }),
        body({ website: "ftp://files.example.com" }),
        body({ website: "not a url" }),
        body({ displayOrder: "first" }),
        body({ status: "Published" }),
      ];
      for (const payload of bad) expect((await api("post", BASE, admin).send(payload)).status).toBe(400);
      const noSite = body();
      delete noSite.website;
      expect((await api("post", BASE, admin).send(noSite)).status).toBe(400);
      expect(await col("partnercompanies").countDocuments()).toBe(before);
    });

    test("unknown company or logo is 400", async () => {
      const company999 = await api("post", BASE, admin).send(body({ companyId: "C999" }));
      expect(company999.status).toBe(400);
      expect(company999.body.code).toBe("COMPANY_NOT_FOUND");
      const logo999 = await api("post", BASE, admin).send(body({ logoMediaId: "MF999" }));
      expect(logo999.status).toBe(400);
      expect(logo999.body.code).toBe("MEDIA_NOT_FOUND");
    });
  });

  describe("W20 update", () => {
    test("edits fields and records before and after", async () => {
      const partner = await makePartner();
      const res = await api("put", `${BASE}/${partner.id}`, admin).send({ name: "Renamed Partner", displayOrder: 12 });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ name: "Renamed Partner", displayOrder: 12 });
      const row = await col("auditlogs").findOne({ action: "website.partner.update", entityId: partner.id });
      expect(row.before.name).toBe(partner.name);
      expect(row.after.name).toBe("Renamed Partner");
    });

    test("linking to a Suspended company hides the logo, relinking to an Approved one shows it (S66)", async () => {
      const partner = await makePartner({ companyId: "C001" });
      expect((await status(partner.id, "publish")).body.data.visibleOnPublicSite).toBe(true);
      const suspended = await api("put", `${BASE}/${partner.id}`, admin).send({ companyId: "C008" });
      expect(suspended.body.data).toMatchObject({ companyApprovalStatus: "Suspended", visibleOnPublicSite: false });
      const approved = await api("put", `${BASE}/${partner.id}`, admin).send({ companyId: "C002" });
      expect(approved.body.data.visibleOnPublicSite).toBe(true);
      const unlinked = await api("put", `${BASE}/${partner.id}`, admin).send({ companyId: null });
      expect(unlinked.body.data).toMatchObject({ companyId: null, visibleOnPublicSite: true });
    });

    test("400 for empty body, unknown fields, bad values; 404 for unknown partner", async () => {
      const partner = await makePartner();
      expect((await api("put", `${BASE}/${partner.id}`, admin).send({})).status).toBe(400);
      expect((await api("put", `${BASE}/${partner.id}`, admin).send({ status: "Published" })).status).toBe(400);
      expect((await api("put", `${BASE}/${partner.id}`, admin).send({ website: "javascript:alert(1)" })).status).toBe(400);
      expect((await api("put", `${BASE}/${partner.id}`, admin).send({ companyId: "C999" })).status).toBe(400);
      expect((await api("put", `${BASE}/bad-id`, admin).send({ name: "New name" })).status).toBe(400);
      expect((await api("put", `${BASE}/PT999`, admin).send({ name: "New name" })).status).toBe(404);
    });
  });

  describe("W21 status (R28)", () => {
    test("publish, publish again 409, archive, archive again 409, republish", async () => {
      const partner = await makePartner();
      const published = await status(partner.id, "publish");
      expect(published.status).toBe(200);
      expect(published.body.data).toMatchObject({ status: "Published", visibleOnPublicSite: true });
      expect(published.body.data.publishedOn).not.toBeNull();
      expect((await status(partner.id, "publish")).status).toBe(409);

      const archived = await status(partner.id, "archive");
      expect(archived.status).toBe(200);
      expect(archived.body.data).toMatchObject({ status: "Archived", visibleOnPublicSite: false });
      expect((await status(partner.id, "archive")).status).toBe(409);
      expect((await status(partner.id, "publish")).status).toBe(200);

      expect(await col("auditlogs").findOne({ action: "website.partner.publish", entityId: partner.id })).not.toBeNull();
      expect(await col("auditlogs").findOne({ action: "website.partner.archive", entityId: partner.id })).not.toBeNull();
    });

    test("a Draft cannot be archived", async () => {
      const partner = await makePartner();
      expect((await status(partner.id, "archive")).status).toBe(409);
    });

    test("a double click cannot publish twice: exactly one request wins", async () => {
      const partner = await makePartner();
      const results = await Promise.all([status(partner.id, "publish"), status(partner.id, "publish")]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await col("auditlogs").countDocuments({ action: "website.partner.publish", entityId: partner.id })).toBe(1);
    });

    test("bad action is 400, unknown partner is 404", async () => {
      expect((await status("PT001", "delete")).status).toBe(400);
      expect((await status("PT999", "publish")).status).toBe(404);
      expect((await status("PT999", "archive")).status).toBe(404);
    });
  });

  describe("W22 delete (R27)", () => {
    test("Draft can be deleted, then 404", async () => {
      const partner = await makePartner();
      expect((await api("delete", `${BASE}/${partner.id}`, admin)).status).toBe(200);
      expect(await col("partnercompanies").findOne({ _id: partner.id })).toBeNull();
      const row = await col("auditlogs").findOne({ action: "website.partner.delete", entityId: partner.id });
      expect(row.before.name).toBe(partner.name);
      expect((await api("delete", `${BASE}/${partner.id}`, admin)).status).toBe(404);
    });

    test("Published and Archived partners are 409 and stay in the database", async () => {
      const partner = await makePartner();
      await status(partner.id, "publish");
      const res = await api("delete", `${BASE}/${partner.id}`, admin);
      expect(res.status).toBe(409);
      expect(res.body.code).toBe("NOT_DRAFT");
      await status(partner.id, "archive");
      expect((await api("delete", `${BASE}/${partner.id}`, admin)).status).toBe(409);
      expect(await col("partnercompanies").findOne({ _id: partner.id })).not.toBeNull();
      expect((await api("delete", `${BASE}/PT001`, admin)).status).toBe(409);
    });
  });
});
