// Run on the *_test database only, one file at a time: npx jest tests/companyEvaluation.test.js --runInBand
// Afterwards: npm run db:reset-test
const request = require("supertest");
const app = require("../src/app"); // adjust if the starter exports the app elsewhere

const PASSWORD = "Test@1234";
const login = async (email) => {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.data.token;
};

describe("Company evaluation (Step 4b)", () => {
  let approved, other, pending, student;
  let items = [];
  const auth = (t) => ({ Authorization: `Bearer ${t}` });
  const put = (t, id, body) => request(app).put(`/api/company/evaluations/${id}`).set(auth(t)).send(body);
  const submit = (t, id) => request(app).post(`/api/company/evaluations/${id}/submit`).set(auth(t));

  beforeAll(async () => {
    approved = await login("rao@infotech.com"); // C001 Approved
    other = await login("anjali@datasense.ai"); // C004 Approved
    pending = await login("kavita@greenleafsoft.com"); // C006 Pending
    student = await login("ayesha.khan@aisc.edu");
    const res = await request(app).get("/api/company/ojt?limit=100").set(auth(approved));
    items = res.body.data.items;
  });

  test("401 without token, 403 for student", async () => {
    expect((await request(app).get("/api/company/evaluations/AJ006")).status).toBe(401);
    expect((await request(app).get("/api/company/evaluations/AJ006").set(auth(student))).status).toBe(403);
  });

  test("GET returns context; 404 for another company's placement", async () => {
    const id = items[0]._id;
    const res = await request(app).get(`/api/company/evaluations/${id}`).set(auth(approved));
    expect(res.status).toBe(200);
    expect(typeof res.body.data.approvedHours).toBe("number");
    expect(typeof res.body.data.canEvaluate).toBe("boolean");
    const denied = await request(app).get(`/api/company/evaluations/${id}`).set(auth(other));
    expect(denied.status).toBe(404);
  });

  test("PUT 403 for Pending company; 404 for another company", async () => {
    const id = items[0]._id;
    expect((await put(pending, id, { performanceMarks: 10 })).status).toBe(403);
    expect((await put(other, id, { performanceMarks: 10 })).status).toBe(404);
  });

  test("PUT rejects 21, -1, 7.3, 'abc' and unknown fields (S34 / TC-E01)", async () => {
    const id = items[0]._id;
    for (const body of [
      { performanceMarks: 21 },
      { performanceMarks: -1 },
      { punctualityMarks: 7.3 },
      { punctualityMarks: 11 },
      { performanceMarks: "abc" },
      { hoursMarks: 20 },
      { totalMarks: 100 },
      {},
    ]) {
      expect((await put(approved, id, body)).status).toBe(400);
    }
  });

  test("draft -> submit on an eligible placement, then read-only (S35)", async () => {
    let target = null;
    for (const item of items.filter((i) => i.status === "Ongoing")) {
      const res = await request(app).get(`/api/company/evaluations/${item._id}`).set(auth(approved));
      if (res.body.data.canEvaluate) {
        target = { item, ctx: res.body.data };
        break;
      }
    }
    if (!target) return; // no eligible record in the test data

    const id = target.item._id;
    // submit before marks are entered
    if (!target.ctx.evaluation || target.ctx.evaluation.performanceMarks == null) {
      expect((await submit(approved, id)).status).toBe(400);
    }

    const draft = await put(approved, id, { performanceMarks: 15, punctualityMarks: 7.5 });
    expect(draft.status).toBe(200);
    expect(draft.body.data.companyStatus).toBe("Draft");
    const expectedHours = Math.min(20, Math.round((20 * target.ctx.approvedHours) / target.ctx.requiredHours));
    expect(draft.body.data.hoursMarks).toBe(expectedHours); // TC-E03

    const done = await submit(approved, id);
    expect(done.status).toBe(200);
    expect(done.body.data.companyStatus).toBe("Submitted");
    expect(["Not Ready", "Ready"]).toContain(done.body.data.resultStatus);

    expect((await put(approved, id, { performanceMarks: 5 })).status).toBe(409);
    expect((await submit(approved, id)).status).toBe(409);
  });

  test("not eligible placement is blocked (S36)", async () => {
    let target = null;
    for (const item of items.filter((i) => i.status === "Ongoing")) {
      const res = await request(app).get(`/api/company/evaluations/${item._id}`).set(auth(approved));
      if (!res.body.data.canEvaluate && !(res.body.data.evaluation?.companyStatus === "Submitted")) {
        target = item;
        break;
      }
    }
    if (!target) return;
    expect((await put(approved, target._id, { performanceMarks: 10 })).status).toBe(409);
  });
});
