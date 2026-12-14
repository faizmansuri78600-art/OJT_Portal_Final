// Ayesha: News and events N1-N5 (S54, S62, S64, TC-W05, TC-W06, TC-W13). Run on the *_test database.
// npm run db:reset-test && npx jest --runInBand --testTimeout=60000 --forceExit tests/websiteNews.test.js
const request = require("supertest");
const app = require("../src/app");
const { NewsItem, AuditLog } = require("../src/models");
const { login } = require("./helpers/loginShim");

const auth = (t) => ({ Authorization: `Bearer ${t}` });
const day = (n) => new Date(Date.now() + 5.5 * 3600 * 1000 + n * 86400000).toISOString().slice(0, 10);

describe("Website news (N1-N5)", () => {
  let admin, coordinator, student, mentor;
  const list = (t, q = "") => request(app).get(`/api/website/news${q}`).set(auth(t));
  const create = (t, body) => request(app).post("/api/website/news").set(auth(t)).send(body);
  const put = (t, id, body) => request(app).put(`/api/website/news/${id}`).set(auth(t)).send(body);
  const status = (t, id, action) => request(app).patch(`/api/website/news/${id}/status`).set(auth(t)).send({ action });
  const del = (t, id) => request(app).delete(`/api/website/news/${id}`).set(auth(t));
  const valid = (over = {}) => ({ title: "Campus placement drive", summary: "Short summary", body: "Full body text of the news", category: "News", ...over });
  let id;

  beforeAll(async () => {
    admin = await login("ahmed.hod@aisc.edu");
    coordinator = await login("khan.coordinator@aisc.edu");
    student = await login("ayesha.khan@aisc.edu");
    mentor = await login("sharma.faculty@aisc.edu");
  });

  test("401 without token, 403 for student and mentor", async () => {
    expect((await request(app).get("/api/website/news")).status).toBe(401);
    for (const t of [student, mentor]) {
      expect((await list(t)).status).toBe(403);
      expect((await create(t, valid())).status).toBe(403);
    }
  });

  test("N1 list: any status, filters work, expired Published is marked", async () => {
    const all = await list(admin);
    expect(all.status).toBe(200);
    expect(all.body.data.map((n) => n._id)).toEqual(expect.arrayContaining(["NW001", "NW004", "NW005", "NW006"]));
    expect((await list(coordinator)).status).toBe(200);

    const drafts = await list(admin, "?status=Draft");
    expect(drafts.body.data.map((n) => n._id)).toEqual(["NW004"]);
    const events = await list(admin, "?category=Event");
    expect(events.body.data.every((n) => n.category === "Event")).toBe(true);

    const nw6 = all.body.data.find((n) => n._id === "NW006"); // Published, expired
    expect(nw6.isExpired).toBe(true);
    expect(all.body.data.find((n) => n._id === "NW001").isExpired).toBe(false);
    expect((await list(admin, "?status=Foo")).status).toBe(400);
  });

  test("N2 create: 400 for invalid bodies", async () => {
    const bad = [
      valid({ title: "" }),
      valid({ category: "Gossip" }),
      valid({ category: "Event" }), // Event needs eventDate
      valid({ expiresOn: day(-1) }), // before today
      valid({ expiresOn: "31-12-2030" }),
      valid({ coverMediaId: "MF9999" }), // media does not exist
      valid({ status: "Published" }), // status cannot be sent
    ];
    for (const body of bad) expect((await create(admin, body)).status).toBe(400);
  });

  test("N2 create by coordinator: Draft, id NW..., creator from token, audit row, tags stripped (TC-W13)", async () => {
    const res = await create(coordinator, valid({ title: "<script>alert(1)</script>Placement drive" }));
    expect(res.status).toBe(201);
    id = res.body.data._id;
    expect(id).toMatch(/^NW\d+$/);
    expect(res.body.data.status).toBe("Draft");
    expect(res.body.data.createdByRole).toBe("CollegeCoordinator");
    expect(res.body.data.createdByUserId).toBe("U003");
    expect(res.body.data.title).not.toMatch(/<script/i);
    expect(await NewsItem.findById(id).lean()).toBeTruthy();
    expect(await AuditLog.countDocuments({ action: "website.news.create", entityId: id })).toBe(1);
  });

  test("N2 create Event with eventDate works", async () => {
    const res = await create(admin, valid({ category: "Event", eventDate: day(5), expiresOn: day(6) }));
    expect(res.status).toBe(201);
    expect(res.body.data.eventDate).toBe(day(5));
    await del(admin, res.body.data._id); // clean up
  });

  test("N3 update: 404, 400, success + audit with before/after", async () => {
    expect((await put(admin, "NW999", { title: "Updated title" })).status).toBe(404);
    expect((await put(admin, id, {})).status).toBe(400);
    expect((await put(admin, "X1", { title: "Updated title" })).status).toBe(400);
    expect((await put(admin, id, { category: "Event" })).status).toBe(400); // Event needs eventDate
    expect((await put(admin, id, { expiresOn: day(-3) })).status).toBe(400);

    const ok = await put(admin, id, { title: "Updated title", summary: "<b>Bold</b> summary" });
    expect(ok.status).toBe(200);
    expect(ok.body.data.title).toBe("Updated title");
    expect(ok.body.data.summary).not.toMatch(/<b>/);
    const audit = await AuditLog.findOne({ action: "website.news.update", entityId: id }).lean();
    expect(audit.before.title).not.toBe("Updated title");
    expect(audit.after.title).toBe("Updated title");
  });

  test("N4 status: publish sets publishedOn, repeat 409, archive, republish allowed (R28)", async () => {
    expect((await status(admin, "NW999", "publish")).status).toBe(404);
    expect((await request(app).patch(`/api/website/news/${id}/status`).set(auth(admin)).send({ action: "delete" })).status).toBe(400);
    expect((await status(student, id, "publish")).status).toBe(403);

    const pub = await status(admin, id, "publish");
    expect(pub.status).toBe(200);
    expect(pub.body.data.status).toBe("Published");
    expect(pub.body.data.publishedOn).toBeTruthy();
    expect((await status(admin, id, "publish")).status).toBe(409); // already Published

    // visible on the public site now (S62)
    const pubList = await request(app).get("/api/public/news");
    expect(pubList.body.data.items.map((n) => n._id)).toContain(id);

    const arc = await status(coordinator, id, "archive");
    expect(arc.status).toBe(200);
    expect(arc.body.data.status).toBe("Archived");
    expect((await status(admin, id, "archive")).status).toBe(409); // Archived cannot be archived
    expect((await request(app).get(`/api/public/news/${id}`)).status).toBe(404); // hidden again

    expect((await status(admin, id, "publish")).status).toBe(200); // Archived -> Published
    expect(await AuditLog.countDocuments({ action: /^website\.news\.(publish|archive)$/, entityId: id })).toBe(3);
  });

  test("N5 delete: Published 409 (S64), Draft deleted with audit, repeat 404", async () => {
    expect((await del(admin, "NW001")).status).toBe(409); // Published
    expect((await del(admin, "NW005")).status).toBe(409); // Archived
    expect((await del(student, "NW004")).status).toBe(403);
    expect((await del(admin, "X1")).status).toBe(400);

    const ok = await del(coordinator, "NW004"); // Draft
    expect(ok.status).toBe(200);
    expect(await NewsItem.findById("NW004").lean()).toBeNull();
    expect(await AuditLog.countDocuments({ action: "website.news.delete", entityId: "NW004" })).toBe(1);
    expect((await del(admin, "NW004")).status).toBe(404);
  });
});
