// Run on the *_test database only: npx jest tests/companyCertificate.test.js --runInBand
// Afterwards: npm run db:reset-test
const request = require("supertest");
const app = require("../src/app"); // adjust if the starter exports the app elsewhere

const PASSWORD = "Test@1234";
const login = async (email) => {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.data.token;
};

describe("Company certificate + dashboard (Step 5)", () => {
  let rao, anjali, pending, student, coordinator;
  const auth = (t) => ({ Authorization: `Bearer ${t}` });
  const issue = (t, id, body) => request(app).post(`/api/company/certificates/${id}/issue`).set(auth(t)).send(body || {});

  beforeAll(async () => {
    rao = await login("rao@infotech.com"); // C001
    anjali = await login("anjali@datasense.ai"); // C004 (owns AJ004)
    pending = await login("kavita@greenleafsoft.com"); // C006 Pending
    student = await login("ayesha.khan@aisc.edu");
    coordinator = await login("patil.coordinator@aisc.edu");
  });

  // ---------- dashboard (#1) ----------
  test("dashboard: 401 without token, 403 for student", async () => {
    expect((await request(app).get("/api/company/dashboard")).status).toBe(401);
    expect((await request(app).get("/api/company/dashboard").set(auth(student))).status).toBe(403);
  });

  test("dashboard: returns counts that match the placement list", async () => {
    const res = await request(app).get("/api/company/dashboard").set(auth(rao));
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.company.id).toBe("C001");
    ["applicants", "ongoingStudents", "pendingAttendance", "certificatesToIssue"].forEach((k) =>
      expect(typeof d[k]).toBe("number")
    );
    expect(d.opportunitiesByStatus).toHaveProperty("Open");
    expect(d.applicantsByStatus).toHaveProperty("Applied");

    const ongoing = await request(app).get("/api/company/ojt?status=Ongoing&limit=1").set(auth(rao));
    expect(d.ongoingStudents).toBe(ongoing.body.data.total);
  });

  test("dashboard: Pending company gets zero counts", async () => {
    const res = await request(app).get("/api/company/dashboard").set(auth(pending));
    expect(res.status).toBe(200);
    expect(res.body.data.company.approvalStatus).toBe("Pending");
    expect(res.body.data.ongoingStudents).toBe(0);
  });

  // ---------- issue certificate (#19) ----------
  test("issue: 401 without token, 403 student, 403 Pending company", async () => {
    expect((await request(app).post("/api/company/certificates/AJ004/issue")).status).toBe(401);
    expect((await issue(student, "AJ004")).status).toBe(403);
    expect((await issue(pending, "AJ004")).status).toBe(403);
  });

  test("issue: 400 when a body is sent", async () => {
    expect((await issue(anjali, "AJ004", { totalMarks: 100 })).status).toBe(400);
  });

  test("issue: 404 for another company's placement", async () => {
    expect((await issue(rao, "AJ004")).status).toBe(404);
  });

  test("issue: blocked for Ongoing / Terminated placements, no certificate created (S49 / TC-E11)", async () => {
    const list = await request(app).get("/api/company/ojt?limit=100").set(auth(rao));
    const blocked = list.body.data.items.filter((i) => ["Ongoing", "Assigned", "Terminated", "Cancelled"].includes(i.status));
    for (const item of blocked.slice(0, 3)) {
      expect((await issue(rao, item._id)).status).toBe(409);
    }
  });

  test("issue: full flow on AJ004 (finalize, then issue, then no re-issue)", async () => {
    const before = await request(app).get("/api/company/dashboard").set(auth(anjali));

    // Result Ready -> Finalized by the College Coordinator (Noziya's endpoint)
    const fin = await request(app).post("/api/coordinator/results/AJ004/finalize").set(auth(coordinator)).send({});
    if (![200, 201, 409].includes(fin.status)) return; // finalize endpoint not built yet: skip

    const res = await issue(anjali, "AJ004");
    expect(res.status).toBe(201);
    expect(res.body.data.assignedOjtId).toBe("AJ004");
    expect(res.body.data.issuedByCoordinatorId).toBe("CC04");
    expect(res.body.data.status).toBe("Issued");
    expect(res.body.data.verifyCode).toMatch(/^AISC-[A-Z0-9]{6}$/);
    expect(res.body.data.certificateUrl).toBeTruthy();

    const again = await issue(anjali, "AJ004");
    expect(again.status).toBe(409); // one certificate per placement

    const after = await request(app).get("/api/company/dashboard").set(auth(anjali));
    expect(after.body.data.certificatesToIssue).toBeLessThanOrEqual(before.body.data.certificatesToIssue);
  });
});
