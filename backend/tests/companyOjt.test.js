// Run on the *_test database only, one file at a time: npx jest tests/companyOjt.test.js --runInBand
// Afterwards: npm run db:reset-test
const request = require("supertest");
const app = require("../src/app"); // adjust if the starter exports the app elsewhere

const PASSWORD = "Test@1234";
const login = async (email) => {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.data.token;
};
const day = (offset) => new Date(Date.now() + 5.5 * 3600 * 1000 + offset * 86400000).toISOString().slice(0, 10);

describe("Company placements (Step 4a)", () => {
  let approved, other, pending, student;
  let items = [];
  const auth = (t) => ({ Authorization: `Bearer ${t}` });
  const join = (t, id, body) => request(app).patch(`/api/company/ojt/${id}/confirm-joining`).set(auth(t)).send(body);
  const terminate = (t, id, body) =>
    request(app).post(`/api/company/ojt/${id}/request-termination`).set(auth(t)).send(body);

  beforeAll(async () => {
    approved = await login("rao@infotech.com"); // C001 Approved
    other = await login("anjali@datasense.ai"); // C004 Approved
    pending = await login("kavita@greenleafsoft.com"); // C006 Pending
    student = await login("ayesha.khan@aisc.edu");
    const res = await request(app).get("/api/company/ojt?limit=100").set(auth(approved));
    items = res.body.data.items;
  });

  test("401 without token, 403 for student", async () => {
    expect((await request(app).get("/api/company/ojt")).status).toBe(401);
    expect((await request(app).get("/api/company/ojt").set(auth(student))).status).toBe(403);
  });

  test("list shows own placements with approvedHours, student, mentor", async () => {
    expect(items.length).toBeGreaterThan(0);
    expect(typeof items[0].approvedHours).toBe("number");
    expect(items[0].student).toBeDefined();
    const theirs = await request(app).get("/api/company/ojt?limit=100").set(auth(other));
    const mine = new Set(items.map((i) => i._id));
    theirs.body.data.items.forEach((i) => expect(mine.has(i._id)).toBe(false));
  });

  test("400 on bad query", async () => {
    const res = await request(app).get("/api/company/ojt?status=Nonsense").set(auth(approved));
    expect(res.status).toBe(400);
  });

  test("confirm-joining: 403 Pending company, 404 other company, 400 bad bodies", async () => {
    const id = items[0]._id;
    expect((await join(pending, id, { startDate: day(0), endDate: day(60) })).status).toBe(403);
    expect((await join(other, id, { startDate: day(0), endDate: day(60) })).status).toBe(404);
    expect((await join(approved, id, { startDate: "31-12-2026", endDate: day(60) })).status).toBe(400);
    expect((await join(approved, id, { startDate: day(0), endDate: day(60), status: "Ongoing" })).status).toBe(400);
  });

  test("confirm-joining on an Assigned placement (S23, TC-J03)", async () => {
    const target = items.find((i) => i.status === "Assigned" && i.facultyId);
    if (!target) return; // no suitable record in the test data

    // end before start
    expect((await join(approved, target._id, { startDate: day(10), endDate: day(1) })).status).toBe(400);
    // supervisor from another company
    const foreign = await join(approved, target._id, { startDate: day(0), endDate: day(60), supervisorId: "CC04" });
    expect(foreign.status).toBe(400);
    // valid, default supervisor = caller
    const okRes = await join(approved, target._id, { startDate: day(0), endDate: day(60) });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.status).toBe("Ongoing");
    expect(okRes.body.data.supervisorId).toBe("CC01");
    // second time
    expect((await join(approved, target._id, { startDate: day(0), endDate: day(60) })).status).toBe(409);
  });

  test("confirm-joining on a non-Assigned placement is 409", async () => {
    const target = items.find((i) => i.status === "Completed");
    if (!target) return;
    expect((await join(approved, target._id, { startDate: day(0), endDate: day(60) })).status).toBe(409);
  });

  test("request-termination: reason required, then stored once (S33)", async () => {
    const target = items.find((i) => i.status === "Ongoing");
    if (!target) return;
    expect((await terminate(approved, target._id, {})).status).toBe(400);
    const first = await terminate(approved, target._id, { reason: "Student left without notice" });
    expect(first.status).toBe(200);
    expect(first.body.data.terminationRequest.status).toBe("Pending");
    expect(first.body.data.status).toBe("Ongoing"); // only the Coordinator terminates
    expect((await terminate(approved, target._id, { reason: "Student left without notice" })).status).toBe(409);
  });

  test("request-termination: 409 for a Completed placement, 404 for another company", async () => {
    const done = items.find((i) => i.status === "Completed");
    if (done) expect((await terminate(approved, done._id, { reason: "Too late to terminate" })).status).toBe(409);
    expect((await terminate(other, items[0]._id, { reason: "Not my placement" })).status).toBe(404);
  });
});
