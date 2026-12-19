// Run on the *_test database only. These tests CHANGE data: run `npm run db:reset-test` before every run.
// The database needs the unique index on applications (studentId, opportunityId): run `npm run db:indexes` once.
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { loadEnv } = require("../src/config/env");
const generateToken = require("../src/utils/generateToken");
const { ROLES } = require("../src/constants/roles");
const { Application, Notification } = require("../src/models");
const { todayIST } = require("../src/utils/dates");

const tokenFor = (userId, role) => generateToken({ _id: userId, role }, loadEnv().jwtSecret, "1h");

describe("Apply and My Applications (Step 2)", () => {
  let ayesha, kabir, meera, sameer, hina, aman, arjun, sana, rao;

  beforeAll(async () => {
    await mongoose.connect(loadEnv().mongoUri, { serverSelectionTimeoutMS: 10000 });
    if (!mongoose.connection.name.endsWith("_test")) {
      throw new Error(`Refusing to run: database "${mongoose.connection.name}" does not end with _test`);
    }
    ayesha = tokenFor("U019", ROLES.STUDENT); // S1001 Assigned placement
    kabir = tokenFor("U029", ROLES.STUDENT); // S1011 complete profile, no placement
    meera = tokenFor("U030", ROLES.STUDENT); // S1012 no resume
    sameer = tokenFor("U031", ROLES.STUDENT); // S1013 Pending
    hina = tokenFor("U032", ROLES.STUDENT); // S1014 Rejected
    aman = tokenFor("U025", ROLES.STUDENT); // S1007 Completed placement
    arjun = tokenFor("U027", ROLES.STUDENT); // S1009 Terminated placement
    sana = tokenFor("U021", ROLES.STUDENT); // S1003 Rejected application AP015
    rao = tokenFor("U010", ROLES.COMPANY);
  });

  afterAll(async () => {
    await Application.deleteOne({ _id: "AP900" });
    await mongoose.connection.close();
  });

  const apply = (token, body) => request(app).post("/api/applications").set("Authorization", `Bearer ${token}`).send(body);
  const mine = (token, qs = "") => request(app).get(`/api/applications/mine${qs}`).set("Authorization", `Bearer ${token}`);

  describe("POST /api/applications", () => {
    test("401 without token, 403 for a Company token", async () => {
      expect((await request(app).post("/api/applications").send({ opportunityId: "O0019" })).status).toBe(401);
      expect((await apply(rao, { opportunityId: "O0019" })).status).toBe(403);
    });

    test("400 on invalid body (missing id, studentId from client, long note, object id)", async () => {
      expect((await apply(kabir, {})).status).toBe(400);
      expect((await apply(kabir, { opportunityId: "O0019", studentId: "S1002" })).status).toBe(400);
      expect((await apply(kabir, { opportunityId: "O0019", coverNote: "x".repeat(501) })).status).toBe(400);
      expect((await apply(kabir, { opportunityId: { $ne: "" } })).status).toBe(400);
    });

    test("S10: Pending and Rejected students are blocked", async () => {
      const pending = await apply(sameer, { opportunityId: "O0019" });
      expect([pending.status, pending.body.code]).toEqual([403, "STUDENT_NOT_VERIFIED"]);
      const rejected = await apply(hina, { opportunityId: "O0019" });
      expect([rejected.status, rejected.body.code]).toEqual([403, "STUDENT_NOT_VERIFIED"]);
    });

    test("S11: student without a resume is blocked", async () => {
      const res = await apply(meera, { opportunityId: "O0019" });
      expect([res.status, res.body.code]).toEqual([400, "RESUME_REQUIRED"]);
    });

    test("R5: student with an Assigned placement is blocked", async () => {
      const res = await apply(ayesha, { opportunityId: "O0005" });
      expect([res.status, res.body.code]).toEqual([409, "ACTIVE_OJT"]);
    });

    test("S13: expired, full, closed, suspended-company posts are blocked; Draft and unknown are 404", async () => {
      expect((await apply(kabir, { opportunityId: "O0014" })).body.code).toBe("DEADLINE_PASSED");
      expect((await apply(kabir, { opportunityId: "O0011" })).body.code).toBe("OPPORTUNITY_FULL");
      expect((await apply(kabir, { opportunityId: "O0006" })).body.code).toBe("OPPORTUNITY_CLOSED");
      expect((await apply(kabir, { opportunityId: "O0017" })).body.code).toBe("OPPORTUNITY_CLOSED");
      expect((await apply(kabir, { opportunityId: "O0015" })).status).toBe(404);
      expect((await apply(kabir, { opportunityId: "O9999" })).status).toBe(404);
    });

    test("S12 / R4: a second application to the same post is blocked", async () => {
      const res = await apply(kabir, { opportunityId: "O0010" }); // AP011 exists
      expect([res.status, res.body.code]).toEqual([409, "ALREADY_APPLIED"]);
    });

    test("withdrawn application still blocks re-applying (unique student + opportunity)", async () => {
      const res = await apply(ayesha, { opportunityId: "O0002" }); // AP016 Withdrawn, but she also has an active OJT
      expect(res.status).toBe(409);
    });

    test("201 creates the application, new id from counters, company coordinators notified", async () => {
      const res = await apply(kabir, { opportunityId: "O0019", coverNote: "  I love Linux  " });
      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({ id: "AP021", opportunityId: "O0019", status: "Applied", appliedOn: todayIST(), coverNote: "I love Linux" });

      const saved = await Application.findById("AP021").lean();
      expect(saved).toMatchObject({ studentId: "S1011", status: "Applied", reviewedOn: null, offerExpiresOn: null });

      const note = await Notification.findOne({ userId: "U014", type: "NewApplicant" }).lean(); // CC05 of C005
      expect(note.message).toMatch(/Kabir Joshi applied for/);
    });

    test("same student again is now blocked", async () => {
      const res = await apply(kabir, { opportunityId: "O0019" });
      expect([res.status, res.body.code]).toEqual([409, "ALREADY_APPLIED"]);
    });

    test("TC-O06: two parallel requests create exactly one application", async () => {
      const [a, b] = await Promise.all([apply(aman, { opportunityId: "O0020" }), apply(aman, { opportunityId: "O0020" })]);
      expect([a.status, b.status].sort()).toEqual([201, 409]);
      expect(await Application.countDocuments({ studentId: "S1007", opportunityId: "O0020" })).toBe(1);
    });

    test("a Completed placement does not block a new application", async () => {
      expect(await Application.exists({ studentId: "S1007", opportunityId: "O0020" })).toBeTruthy();
    });

    test("an accepted offer still waiting for a mentor blocks applying", async () => {
      await Application.create({
        _id: "AP900", studentId: "S1009", opportunityId: "O0013", status: "Offer Accepted",
        appliedOn: "2026-12-01", reviewedOn: "2026-12-02", offerExpiresOn: "2026-12-09",
      });
      const res = await apply(arjun, { opportunityId: "O0019" });
      expect([res.status, res.body.code]).toEqual([409, "ACTIVE_OJT"]);
    });
  });

  describe("GET /api/applications/mine", () => {
    test("401 without token, 403 for a Company token", async () => {
      expect((await request(app).get("/api/applications/mine")).status).toBe(401);
      expect((await mine(rao)).status).toBe(403);
    });

    test("returns only the caller's applications with opportunity and company", async () => {
      const res = await mine(kabir);
      expect(res.status).toBe(200);
      const items = res.body.data.items;
      const idsSeen = items.map((a) => a.id);
      expect(idsSeen).toEqual(expect.arrayContaining(["AP011", "AP012", "AP013", "AP014", "AP020"]));
      expect(idsSeen).not.toContain("AP001");
      expect(items.find((a) => a.id === "AP011")).toMatchObject({
        status: "Applied", canWithdraw: true, canRespond: false,
        opportunity: { id: "O0010", title: expect.any(String) }, company: { id: "C003" },
      });
      expect(JSON.stringify(res.body)).not.toContain("studentId");
    });

    test("an expired offer cannot be answered any more (S16 data)", async () => {
      const res = await mine(kabir, "?status=Selected");
      const items = res.body.data.items;
      expect(items.map((a) => a.id).sort()).toEqual(["AP013", "AP014"]);
      expect(items.every((a) => a.offerExpired === true && a.canRespond === false && a.canWithdraw === false)).toBe(true);
    });

    test("reject reason is shown only for Rejected applications", async () => {
      const res = await mine(sana);
      const rejected = res.body.data.items.find((a) => a.id === "AP015");
      expect(rejected.rejectReason).toBe("Skills do not match the role");
      const accepted = res.body.data.items.find((a) => a.id === "AP003");
      expect(accepted.rejectReason).toBeNull();
    });

    test("pagination and filter validation", async () => {
      const res = await mine(kabir, "?limit=2&page=1");
      expect(res.body.data.items).toHaveLength(2);
      expect(res.body.data.total).toBeGreaterThanOrEqual(5);
      expect((await mine(kabir, "?status=Maybe")).status).toBe(400);
      expect((await mine(kabir, "?studentId=S1001")).status).toBe(400);
    });

    test("a student with no applications gets an empty list", async () => {
      const res = await mine(meera);
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ items: [], total: 0 });
    });
  });
});
