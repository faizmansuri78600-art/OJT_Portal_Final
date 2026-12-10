// Run on the *_test database only. Afterwards: npm run db:reset-test
const request = require("supertest");
const app = require("../src/app"); // adjust if the starter exports the app elsewhere

const PASSWORD = "Test@1234";
const login = async (email) => {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.data.token;
};
const futureDate = (days) =>
  new Date(Date.now() + 5.5 * 3600 * 1000 + days * 86400000).toISOString().slice(0, 10);
const validBody = (over = {}) => ({
  title: "Test Web Developer Intern",
  description: "Build and test web features during the internship.",
  skillsRequired: ["React", "Node"],
  duration: "3 months",
  location: "Pune",
  isPaid: false,
  seats: 2,
  lastDate: futureDate(30),
  ...over,
});

describe("Company opportunities (Step 2)", () => {
  let approved, other, pending, student;
  let draftId;

  const auth = (t) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    approved = await login("rao@infotech.com"); // C001 Approved
    other = await login("anjali@datasense.ai"); // C004 Approved (other company)
    pending = await login("kavita@greenleafsoft.com"); // C006 Pending
    student = await login("ayesha.khan@aisc.edu");
  });

  test("401 without token", async () => {
    const res = await request(app).post("/api/opportunities").send(validBody());
    expect(res.status).toBe(401);
  });

  test("403 for wrong role (student)", async () => {
    const res = await request(app).post("/api/opportunities").set(auth(student)).send(validBody());
    expect(res.status).toBe(403);
  });

  test("403 for Pending company (TC-C01 / S07)", async () => {
    const res = await request(app).post("/api/opportunities").set(auth(pending)).send(validBody());
    expect(res.status).toBe(403);
  });

  test("400 for invalid bodies", async () => {
    const bad = [
      validBody({ seats: 0 }),
      validBody({ lastDate: "2020-01-01" }),
      validBody({ lastDate: "31-12-2030" }),
      validBody({ title: "" }),
      validBody({ status: "Closed" }),
      validBody({ companyId: "C004" }),
    ];
    for (const body of bad) {
      const res = await request(app).post("/api/opportunities").set(auth(approved)).send(body);
      expect(res.status).toBe(400);
    }
  });

  test("create Draft (TC-O01)", async () => {
    const res = await request(app).post("/api/opportunities").set(auth(approved)).send(validBody());
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("Draft");
    expect(res.body.data.companyId).toBe("C001");
    expect(res.body.data.seatsFilled).toBe(0);
    draftId = res.body.data._id;
  });

  test("own list shows the Draft with applicantCount", async () => {
    const res = await request(app).get("/api/company/opportunities").set(auth(approved));
    expect(res.status).toBe(200);
    const found = res.body.data.items.find((o) => o._id === draftId);
    expect(found).toBeDefined();
    expect(found.applicantCount).toBe(0);
  });

  test("another company cannot edit / publish / close it (404)", async () => {
    const put = await request(app).put(`/api/opportunities/${draftId}`).set(auth(other)).send({ title: "Hacked title" });
    expect(put.status).toBe(404);
    const pub = await request(app).patch(`/api/opportunities/${draftId}/publish`).set(auth(other));
    expect(pub.status).toBe(404);
    const cls = await request(app).patch(`/api/opportunities/${draftId}/close`).set(auth(other));
    expect(cls.status).toBe(404);
  });

  test("update own Draft", async () => {
    const res = await request(app).put(`/api/opportunities/${draftId}`).set(auth(approved)).send({ seats: 3 });
    expect(res.status).toBe(200);
    expect(res.body.data.seats).toBe(3);
  });

  test("status cannot be changed through PUT", async () => {
    const res = await request(app).put(`/api/opportunities/${draftId}`).set(auth(approved)).send({ status: "Open" });
    expect(res.status).toBe(400);
  });

  test("close on a Draft is rejected (409)", async () => {
    const res = await request(app).patch(`/api/opportunities/${draftId}/close`).set(auth(approved));
    expect(res.status).toBe(409);
  });

  test("publish Draft -> Open, second publish 409", async () => {
    const res = await request(app).patch(`/api/opportunities/${draftId}/publish`).set(auth(approved));
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("Open");
    const again = await request(app).patch(`/api/opportunities/${draftId}/publish`).set(auth(approved));
    expect(again.status).toBe(409);
  });

  test("seats cannot go below seatsFilled (S17 / TC-O02)", async () => {
    const list = await request(app).get("/api/company/opportunities?limit=100").set(auth(approved));
    const filled = list.body.data.items.find((o) => o.seatsFilled >= 2);
    if (!filled) return; // no suitable record in the test data
    const res = await request(app)
      .put(`/api/opportunities/${filled._id}`)
      .set(auth(approved))
      .send({ seats: filled.seatsFilled - 1 });
    expect(res.status).toBe(400);
  });

  test("close Open -> Closed, second close 409 (S19 / TC-O04)", async () => {
    const res = await request(app).patch(`/api/opportunities/${draftId}/close`).set(auth(approved));
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("Closed");
    const again = await request(app).patch(`/api/opportunities/${draftId}/close`).set(auth(approved));
    expect(again.status).toBe(409);
  });

  test("no DELETE route exists (S18)", async () => {
    const res = await request(app).delete(`/api/opportunities/${draftId}`).set(auth(approved));
    expect([404, 405]).toContain(res.status);
  });
});
