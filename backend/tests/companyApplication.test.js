// Run on the *_test database only. Afterwards: npm run db:reset-test
const request = require("supertest");
const app = require("../src/app"); // adjust if the starter exports the app elsewhere

const PASSWORD = "Test@1234";
const login = async (email) => {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.data.token;
};

describe("Company applications (Step 3)", () => {
  let approved, other, pending, student;
  let items = [];
  const auth = (t) => ({ Authorization: `Bearer ${t}` });
  const patch = (t, id, body) =>
    request(app).patch(`/api/company/applications/${id}/status`).set(auth(t)).send(body);

  beforeAll(async () => {
    approved = await login("rao@infotech.com"); // C001 Approved
    other = await login("anjali@datasense.ai"); // C004 Approved (other company)
    pending = await login("kavita@greenleafsoft.com"); // C006 Pending
    student = await login("ayesha.khan@aisc.edu");
    const res = await request(app).get("/api/company/applications?limit=100").set(auth(approved));
    items = res.body.data.items;
  });

  test("401 without token", async () => {
    const res = await request(app).get("/api/company/applications");
    expect(res.status).toBe(401);
  });

  test("403 for wrong role", async () => {
    const res = await request(app).get("/api/company/applications").set(auth(student));
    expect(res.status).toBe(403);
  });

  test("list returns only own opportunities' applications with student info", async () => {
    expect(items.length).toBeGreaterThan(0);
    const other_ = await request(app).get("/api/company/applications?limit=100").set(auth(other));
    const mine = new Set(items.map((i) => i._id));
    other_.body.data.items.forEach((i) => expect(mine.has(i._id)).toBe(false));
    expect(items[0].student).toBeDefined();
    expect(items[0].opportunity).toBeDefined();
  });

  test("400 on bad query", async () => {
    const res = await request(app).get("/api/company/applications?status=Nonsense").set(auth(approved));
    expect(res.status).toBe(400);
  });

  test("detail works for own, 404 for another company (TC-O12)", async () => {
    const id = items[0]._id;
    const ok = await request(app).get(`/api/company/applications/${id}`).set(auth(approved));
    expect(ok.status).toBe(200);
    expect(ok.body.data.student.rollNumber).toBeDefined();
    const denied = await request(app).get(`/api/company/applications/${id}`).set(auth(other));
    expect(denied.status).toBe(404);
  });

  test("status change: 403 for Pending company", async () => {
    const res = await patch(pending, items[0]._id, { status: "Under Review" });
    expect(res.status).toBe(403);
  });

  test("status change: 404 for another company's application", async () => {
    const res = await patch(other, items[0]._id, { status: "Under Review" });
    expect(res.status).toBe(404);
  });

  test("status change: 400 for invalid bodies", async () => {
    const id = items[0]._id;
    expect((await patch(approved, id, { status: "Offer Accepted" })).status).toBe(400);
    expect((await patch(approved, id, { status: "Rejected" })).status).toBe(400); // reason missing
    expect((await patch(approved, id, { status: "Selected", reason: "x" })).status).toBe(400);
    expect((await patch(approved, id, { status: "Under Review", studentId: "S1001" })).status).toBe(400);
  });

  test("Applied -> Selected is blocked; Applied -> Under Review -> Rejected works", async () => {
    const target = items.find((i) => i.status === "Applied");
    if (!target) return; // no suitable record in the test data
    expect((await patch(approved, target._id, { status: "Selected" })).status).toBe(409);

    const ur = await patch(approved, target._id, { status: "Under Review" });
    expect(ur.status).toBe(200);
    expect(ur.body.data.status).toBe("Under Review");

    const rej = await patch(approved, target._id, { status: "Rejected", reason: "Skills do not match" });
    expect(rej.status).toBe(200);
    expect(rej.body.data.rejectReason).toBe("Skills do not match");

    expect((await patch(approved, target._id, { status: "Under Review" })).status).toBe(409);
  });

  test("Under Review -> Selected sets offerExpiresOn, or 409 when seats are full (S20)", async () => {
    const target = items.filter((i) => i.status === "Applied").slice(1)[0];
    if (!target) return;
    expect((await patch(approved, target._id, { status: "Under Review" })).status).toBe(200);

    const full = target.opportunity.seatsFilled >= target.opportunity.seats;
    const res = await patch(approved, target._id, { status: "Selected" });
    if (full) {
      expect(res.status).toBe(409);
    } else {
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe("Selected");
      expect(res.body.data.offerExpiresOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
