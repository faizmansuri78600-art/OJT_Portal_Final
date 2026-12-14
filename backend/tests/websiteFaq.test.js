// Ayesha: FAQs W8-W12 (S55, S64, TC-W15, TC-W19). Admin only. Run on the *_test database.
// npm run db:reset-test && npx jest --runInBand --testTimeout=60000 --forceExit tests/websiteFaq.test.js
const request = require("supertest");
const app = require("../src/app");
const { Faq, AuditLog } = require("../src/models");
const { login } = require("./helpers/loginShim");

const auth = (t) => ({ Authorization: `Bearer ${t}` });

describe("Admin FAQs (W8-W12)", () => {
  let admin, coordinator, student;
  const list = (t, q = "") => request(app).get(`/api/admin/website/faqs${q}`).set(auth(t));
  const create = (t, body) => request(app).post("/api/admin/website/faqs").set(auth(t)).send(body);
  const put = (t, id, body) => request(app).put(`/api/admin/website/faqs/${id}`).set(auth(t)).send(body);
  const status = (t, id, action) => request(app).patch(`/api/admin/website/faqs/${id}/status`).set(auth(t)).send({ action });
  const del = (t, id) => request(app).delete(`/api/admin/website/faqs/${id}`).set(auth(t));
  const valid = (over = {}) => ({ question: "How do I apply for OJT?", answer: "Log in and open Browse Opportunities.", category: "Student", displayOrder: 20, ...over });
  let id;

  beforeAll(async () => {
    admin = await login("ahmed.hod@aisc.edu");
    coordinator = await login("khan.coordinator@aisc.edu");
    student = await login("ayesha.khan@aisc.edu");
  });

  test("401 without token, 403 for coordinator and student", async () => {
    expect((await request(app).get("/api/admin/website/faqs")).status).toBe(401);
    for (const t of [coordinator, student]) {
      expect((await list(t)).status).toBe(403);
      expect((await create(t, valid())).status).toBe(403);
      expect((await del(t, "FQ007")).status).toBe(403);
    }
  });

  test("W8 list: all FAQs, filters, ordered by category then displayOrder", async () => {
    const all = await list(admin);
    expect(all.status).toBe(200);
    expect(all.body.data.length).toBeGreaterThanOrEqual(8);
    const cats = all.body.data.map((f) => f.category);
    expect(cats).toEqual([...cats].sort()); // Company, General, Student

    expect((await list(admin, "?status=Draft")).body.data.map((f) => f._id)).toEqual(["FQ007"]);
    const students = await list(admin, "?category=Student");
    expect(students.body.data.every((f) => f.category === "Student")).toBe(true);
    expect((await list(admin, "?category=Other")).status).toBe(400);
  });

  test("W9 create: 400 for invalid bodies", async () => {
    const bad = [
      valid({ question: "" }),
      valid({ answer: "" }),
      valid({ category: "Other" }),
      valid({ displayOrder: "3" }), // string
      valid({ displayOrder: -1 }),
      valid({ status: "Published" }), // status cannot be sent
      { question: "How do I apply?", answer: "Click apply." }, // missing category and displayOrder
    ];
    for (const body of bad) expect((await create(admin, body)).status).toBe(400);
  });

  test("W9 create: Draft, id FQ..., tags stripped, audit row (TC-W19)", async () => {
    const res = await create(admin, valid({ question: "<script>alert(1)</script>How do I apply?" }));
    expect(res.status).toBe(201);
    id = res.body.data._id;
    expect(id).toMatch(/^FQ\d+$/);
    expect(res.body.data.status).toBe("Draft");
    expect(res.body.data.question).not.toMatch(/<script/i);
    expect(await Faq.findById(id).lean()).toBeTruthy();
    expect(await AuditLog.countDocuments({ action: "website.faq.create", entityId: id })).toBe(1);
  });

  test("W10 update: 404, 400, success with audit before/after", async () => {
    expect((await put(admin, "FQ999", { answer: "New answer" })).status).toBe(404);
    expect((await put(admin, id, {})).status).toBe(400);
    expect((await put(admin, "X1", { answer: "New answer" })).status).toBe(400);
    expect((await put(admin, id, { category: "Nope" })).status).toBe(400);

    const ok = await put(admin, id, { answer: "New answer text", displayOrder: 3 });
    expect(ok.status).toBe(200);
    expect(ok.body.data.answer).toBe("New answer text");
    expect(ok.body.data.displayOrder).toBe(3);
    const audit = await AuditLog.findOne({ action: "website.faq.update", entityId: id }).lean();
    expect(audit.before.answer).not.toBe("New answer text");
    expect(audit.after.answer).toBe("New answer text");
  });

  test("W11 status: publish, repeat 409, shows on public site, archive hides it, republish ok (S55)", async () => {
    expect((await status(admin, "FQ999", "publish")).status).toBe(404);
    expect((await request(app).patch(`/api/admin/website/faqs/${id}/status`).set(auth(admin)).send({ action: "remove" })).status).toBe(400);

    const pub = await status(admin, id, "publish");
    expect(pub.status).toBe(200);
    expect(pub.body.data.status).toBe("Published");
    expect((await status(admin, id, "publish")).status).toBe(409);

    const pubList = await request(app).get("/api/public/faqs");
    expect(JSON.stringify(pubList.body.data)).toContain("New answer text");

    const arc = await status(admin, id, "archive");
    expect(arc.status).toBe(200);
    expect(arc.body.data.status).toBe("Archived");
    expect((await status(admin, id, "archive")).status).toBe(409);
    expect(JSON.stringify((await request(app).get("/api/public/faqs")).body.data)).not.toContain("New answer text");

    expect((await status(admin, id, "publish")).status).toBe(200);
  });

  test("W12 delete: Published 409 (S64), Archived 409, Draft deleted with audit, repeat 404", async () => {
    expect((await del(admin, "FQ001")).status).toBe(409); // Published
    expect((await del(admin, "FQ008")).status).toBe(409); // Archived
    expect((await del(admin, "X1")).status).toBe(400);

    const ok = await del(admin, "FQ007"); // Draft
    expect(ok.status).toBe(200);
    expect(await Faq.findById("FQ007").lean()).toBeNull();
    expect(await AuditLog.countDocuments({ action: "website.faq.delete", entityId: "FQ007" })).toBe(1);
    expect((await del(admin, "FQ007")).status).toBe(404);
  });
});
