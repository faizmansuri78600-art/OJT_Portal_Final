// Run on the *_test database only. After the Rejected test run: npm run db:reset-test
const request = require("supertest");
const app = require("../src/app"); // adjust if the starter exports the app elsewhere

const PASSWORD = "Test@1234";
const login = async (email) => {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.data.token;
};

describe("Company profile (Step 1)", () => {
  let approved, pending, rejected, student;

  beforeAll(async () => {
    approved = await login("rao@infotech.com"); // C001 Approved
    pending = await login("kavita@greenleafsoft.com"); // C006 Pending
    rejected = await login("salman@quickbridgeit.com"); // C007 Rejected
    student = await login("ayesha.khan@aisc.edu");
  });

  test("401 without token", async () => {
    const res = await request(app).get("/api/companies/me");
    expect(res.status).toBe(401);
  });

  test("403 for wrong role", async () => {
    const res = await request(app).get("/api/companies/me").set("Authorization", `Bearer ${student}`);
    expect(res.status).toBe(403);
  });

  test("GET /companies/me returns own company", async () => {
    const res = await request(app).get("/api/companies/me").set("Authorization", `Bearer ${approved}`);
    expect(res.status).toBe(200);
    expect(res.body.data.company._id).toBe("C001");
  });

  test("Pending company can read but not edit", async () => {
    const get = await request(app).get("/api/companies/me").set("Authorization", `Bearer ${pending}`);
    expect(get.status).toBe(200);
    const put = await request(app)
      .put("/api/companies/me")
      .set("Authorization", `Bearer ${pending}`)
      .send({ description: "x" });
    expect(put.status).toBe(403);
  });

  test("PUT 400 on unknown or protected field", async () => {
    const res = await request(app)
      .put("/api/companies/me")
      .set("Authorization", `Bearer ${approved}`)
      .send({ approvalStatus: "Approved" });
    expect(res.status).toBe(400);
  });

  test("PUT updates description (Approved)", async () => {
    const res = await request(app)
      .put("/api/companies/me")
      .set("Authorization", `Bearer ${approved}`)
      .send({ description: "Updated by test" });
    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe("Updated by test");
    expect(res.body.data.approvalStatus).toBe("Approved");
  });

  test("Rejected company edits and returns to Pending (S08)", async () => {
    const res = await request(app)
      .put("/api/companies/me")
      .set("Authorization", `Bearer ${rejected}`)
      .send({ description: "Resubmitted with corrections" });
    expect(res.status).toBe(200);
    expect(res.body.data.approvalStatus).toBe("Pending");
    expect(res.body.data.rejectReason).toBeUndefined();
  });

  test("GET /companies/me/coordinators lists same-company colleagues only", async () => {
    const res = await request(app)
      .get("/api/companies/me/coordinators")
      .set("Authorization", `Bearer ${approved}`);
    expect(res.status).toBe(200);
    const ids = res.body.data.map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(["CC01", "CC09"]));
    expect(ids).not.toContain("CC04");
  });
});
