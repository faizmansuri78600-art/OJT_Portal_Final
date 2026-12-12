// Run on the *_test database only. Read-only tests (they do not change data).
// Dates: seed data has lastDate 2026-12-31 for most Open posts, so run this before that date or
// refresh the dates in database/atlas-data/08_ojtopportunities.json.
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { loadEnv } = require("../src/config/env");
const generateToken = require("../src/utils/generateToken");
const { ROLES } = require("../src/constants/roles");

const tokenFor = (userId, role) => generateToken({ _id: userId, role }, loadEnv().jwtSecret, "1h");

describe("Browse opportunities (Step 2)", () => {
  let ayesha, kabir, meera, sameer, rao, khan, admin, faculty;

  beforeAll(async () => {
    await mongoose.connect(loadEnv().mongoUri, { serverSelectionTimeoutMS: 10000 });
    if (!mongoose.connection.name.endsWith("_test")) {
      throw new Error(`Refusing to run: database "${mongoose.connection.name}" does not end with _test`);
    }
    ayesha = tokenFor("U019", ROLES.STUDENT); // S1001: Assigned placement
    kabir = tokenFor("U029", ROLES.STUDENT); // S1011: complete profile, has applications
    meera = tokenFor("U030", ROLES.STUDENT); // S1012: no resume
    sameer = tokenFor("U031", ROLES.STUDENT); // S1013: Pending
    rao = tokenFor("U010", ROLES.COMPANY); // CC01, company C001
    khan = tokenFor("U003", ROLES.COORDINATOR);
    admin = tokenFor("U001", ROLES.ADMIN);
    faculty = tokenFor("U005", ROLES.MENTOR);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  const list = (token, qs = "") => request(app).get(`/api/opportunities${qs}`).set("Authorization", `Bearer ${token}`);
  const detail = (token, id) => request(app).get(`/api/opportunities/${id}`).set("Authorization", `Bearer ${token}`);
  const ids = (res) => res.body.data.items.map((o) => o.id).sort();

  describe("GET /api/opportunities", () => {
    test("401 without token, 403 for a Mentor token", async () => {
      expect((await request(app).get("/api/opportunities")).status).toBe(401);
      expect((await list(faculty)).status).toBe(403);
    });

    test("student sees only Open + approved company + before last date + seats left", async () => {
      const res = await list(ayesha, "?limit=50");
      expect(res.status).toBe(200);
      const got = ids(res);
      expect(got).toEqual(expect.arrayContaining(["O0001", "O0002", "O0003", "O0004", "O0005", "O0010", "O0012", "O0013", "O0018", "O0019", "O0020"]));
      expect(got).not.toContain("O0006"); // Closed
      expect(got).not.toContain("O0011"); // full
      expect(got).not.toContain("O0014"); // last date passed
      expect(got).not.toContain("O0015"); // Draft
      expect(got).not.toContain("O0016"); // Draft
      expect(got).not.toContain("O0017"); // suspended company
    });

    test("list item has the card fields and the student's own application status", async () => {
      const res = await list(ayesha, "?limit=50");
      const o1 = res.body.data.items.find((o) => o.id === "O0001");
      expect(o1).toMatchObject({ title: expect.any(String), seatsLeft: 2, mode: "hybrid", status: "Open" });
      expect(o1.skills).toEqual(["React", "Node.js", "MongoDB"]);
      expect(o1.company).toMatchObject({ id: "C001" });
      expect(o1.myApplication).toEqual({ id: "AP001", status: "Offer Accepted" });
      const o2 = res.body.data.items.find((o) => o.id === "O0002");
      expect(o2.myApplication.status).toBe("Withdrawn");
      const o3 = res.body.data.items.find((o) => o.id === "O0003");
      expect(o3.myApplication).toBeNull();
    });

    test("filters: keyword, mode, duration, skills, company, location", async () => {
      expect(ids(await list(ayesha, "?keyword=docker"))).toEqual(["O0002"]);
      expect(ids(await list(ayesha, "?keyword=react"))).toEqual(["O0001", "O0013"]);
      expect(ids(await list(ayesha, "?mode=remote&limit=50"))).toEqual(["O0003", "O0020"]);
      expect(ids(await list(ayesha, "?duration=2%20months&limit=50"))).toEqual(["O0003", "O0020"]);
      expect(ids(await list(ayesha, "?skills=Docker,Flutter"))).toEqual(["O0002", "O0010"]);
      expect(ids(await list(ayesha, "?company=C005&limit=50"))).toEqual(["O0005", "O0013", "O0019"]);
      expect((await list(ayesha, "?location=pune")).body.data.total).toBeGreaterThanOrEqual(11);
      expect((await list(ayesha, "?location=mumbai")).body.data.total).toBe(0);
    });

    test("a student cannot browse a company that is not Approved (C008 suspended)", async () => {
      const res = await list(ayesha, "?company=C008");
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(0);
    });

    test("status filter is ignored for students (they never see Draft)", async () => {
      const res = await list(ayesha, "?status=Draft");
      expect(res.body.data.total).toBeGreaterThan(0);
      expect(res.body.data.items.every((o) => o.status === "Open")).toBe(true);
    });

    test("pagination", async () => {
      const p1 = await list(ayesha, "?limit=2&page=1");
      const p2 = await list(ayesha, "?limit=2&page=2");
      expect(p1.body.data.items).toHaveLength(2);
      expect(p2.body.data.items).toHaveLength(2);
      expect(p1.body.data.total).toBeGreaterThanOrEqual(11);
      expect(ids(p1)).not.toEqual(ids(p2));
    });

    test("search text is escaped, injection and unknown params are rejected (400)", async () => {
      expect((await list(ayesha, "?keyword=.*")).body.data.total).toBe(0);
      expect((await list(ayesha, "?keyword[$ne]=x")).status).toBe(400);
      expect((await list(ayesha, "?limit=500")).status).toBe(400);
      expect((await list(ayesha, "?page=0")).status).toBe(400);
      expect((await list(ayesha, "?mode=teleport")).status).toBe(400);
      expect((await list(ayesha, "?companyId=C002")).status).toBe(400);
    });

    test("company sees only its own opportunities, any status (TC-X03)", async () => {
      const res = await list(rao, "?limit=50");
      expect(res.status).toBe(200);
      expect(ids(res)).toEqual(["O0001", "O0006", "O0011", "O0014"]);
      expect(ids(await list(rao, "?status=Closed"))).toEqual(["O0006"]);
      expect((await list(rao, "?company=C002")).body.data.total).toBe(0);
    });

    test("coordinator and admin see everything including Draft", async () => {
      const draft = await list(khan, "?status=Draft");
      expect(ids(draft)).toEqual(["O0015", "O0016"]);
      expect((await list(admin, "?limit=50")).body.data.total).toBe(20);
    });
  });

  describe("GET /api/opportunities/:id", () => {
    test("401 without token, 403 for a Mentor token", async () => {
      expect((await request(app).get("/api/opportunities/O0001")).status).toBe(401);
      expect((await detail(faculty, "O0001")).status).toBe(403);
    });

    test("student gets full details with company and apply status", async () => {
      const res = await detail(kabir, "O0003"); // Kabir has no application on O0003
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ id: "O0003", status: "Open", description: expect.any(String) });
      expect(res.body.data.company).toMatchObject({ id: "C003", name: expect.any(String) });
      expect(res.body.data.company).toHaveProperty("website");
      expect(res.body.data.apply).toEqual({ canApply: true, reasons: [], myApplication: null });
    });

    test("apply status explains why a student cannot apply", async () => {
      const assigned = await detail(ayesha, "O0004");
      expect(assigned.body.data.apply.canApply).toBe(false);
      expect(assigned.body.data.apply.reasons.map((r) => r.code)).toEqual(["ACTIVE_OJT"]);

      const noResume = await detail(meera, "O0019");
      expect(noResume.body.data.apply.reasons.map((r) => r.code)).toContain("RESUME_REQUIRED");

      const pending = await detail(sameer, "O0019");
      expect(pending.body.data.apply.reasons.map((r) => r.code)).toContain("STUDENT_NOT_VERIFIED");
    });

    test("a student can reopen an expired post they applied to, with reasons", async () => {
      const res = await detail(kabir, "O0014"); // AP020, last date passed
      expect(res.status).toBe(200);
      expect(res.body.data.apply.myApplication).toEqual({ id: "AP020", status: "Applied" });
      expect(res.body.data.apply.reasons.map((r) => r.code)).toEqual(expect.arrayContaining(["DEADLINE_PASSED", "ALREADY_APPLIED"]));
    });

    test("student gets 404 for hidden posts (expired, full, suspended company, Draft)", async () => {
      for (const id of ["O0014", "O0011", "O0017", "O0015", "O0006", "O9999"]) {
        const res = await detail(ayesha, id);
        expect(res.status).toBe(404);
      }
    });

    test("company reads own post (any status), 404 for another company's post (TC-O12)", async () => {
      const own = await detail(rao, "O0006");
      expect(own.status).toBe(200);
      expect(own.body.data).not.toHaveProperty("apply");
      expect((await detail(rao, "O0002")).status).toBe(404);
    });

    test("coordinator can open a Draft", async () => {
      const res = await detail(khan, "O0015");
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe("Draft");
    });

    test("invalid id gives 400", async () => {
      expect((await detail(ayesha, "bad%20id")).status).toBe(400);
    });
  });
});
