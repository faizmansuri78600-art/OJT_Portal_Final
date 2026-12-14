// Ayesha: announcements (4 endpoints). Run on the *_test database. Before: npm run db:reset-test
// npx jest --runInBand --testTimeout=60000 --forceExit tests/announcements.test.js
const request = require("supertest");
const app = require("../src/app");
const { Announcement, Notification, CollegeCoordinator } = require("../src/models");
const { login } = require("./helpers/loginShim");

const auth = (t) => ({ Authorization: `Bearer ${t}` });
const day = (n) => new Date(Date.now() + 5.5 * 3600 * 1000 + n * 86400000).toISOString().slice(0, 10);

describe("Announcements", () => {
  let student, company, mentor, coordinator, admin;
  const ids = (res) => res.body.data.map((a) => a._id);
  const list = (t) => request(app).get("/api/announcements").set(auth(t));
  const create = (t, body) => request(app).post("/api/announcements").set(auth(t)).send(body);
  let createdId;

  beforeAll(async () => {
    student = await login("ayesha.khan@aisc.edu");
    company = await login("rao@infotech.com");
    mentor = await login("sharma.faculty@aisc.edu");
    coordinator = await login("khan.coordinator@aisc.edu");
    admin = await login("ahmed.hod@aisc.edu");
  });

  test("GET: students see All + Students, never expired or other audiences", async () => {
    const res = await list(student);
    expect(res.status).toBe(200);
    const got = ids(res);
    expect(got).toContain("AN004"); // Students
    expect(got).toContain("AN010"); // All
    expect(got).not.toContain("AN001"); // All but expired
    expect(got).not.toContain("AN003"); // Companies
    expect(got).not.toContain("AN006"); // Mentors
  });

  test("GET: company and mentor see only their own audience + All", async () => {
    const c = ids(await list(company));
    expect(c).toEqual(expect.arrayContaining(["AN003", "AN007", "AN010"]));
    expect(c).not.toContain("AN004");
    const m = ids(await list(mentor));
    expect(m).toEqual(expect.arrayContaining(["AN006", "AN010"]));
    expect(m).not.toContain("AN003");
  });

  test("GET: coordinator and admin see every audience, but expired ones stay hidden", async () => {
    for (const t of [coordinator, admin]) {
      const got = ids(await list(t));
      expect(got).toEqual(expect.arrayContaining(["AN003", "AN004", "AN006", "AN010"]));
      expect(got).not.toContain("AN001"); // expired: the spec filters by audience AND expiry for everyone
    }
  });

  test("POST: 403 for student, company and mentor", async () => {
    const body = { title: "Hello all", message: "Test message", audience: "All" };
    for (const t of [student, company, mentor]) expect((await create(t, body)).status).toBe(403);
  });

  test("POST: 400 for invalid bodies", async () => {
    const bad = [
      { message: "Test message", audience: "All" }, // no title
      { title: "Hello all", audience: "All" }, // no message
      { title: "Hello all", message: "Test message" }, // no audience
      { title: "Hello all", message: "Test message", audience: "Everyone" },
      { title: "Hello all", message: "Test message", audience: "All", expiresOn: "31-12-2030" },
      { title: "Hello all", message: "Test message", audience: "All", expiresOn: day(-1) }, // past
      { title: "Hello all", message: "Test message", audience: "All", publishedByCoordinatorId: "CG01" }, // unknown field
    ];
    for (const body of bad) expect((await create(coordinator, body)).status).toBe(400);
  });

  test("POST by coordinator: 201, id AN..., publisher = coordinator profile, only Mentors are notified", async () => {
    const mentorUserCount = await Notification.countDocuments({ userId: "U005" });
    const studentNotifCount = await Notification.countDocuments({ userId: "U019" });

    const res = await create(coordinator, { title: "Mentor meeting", message: "Meeting on Friday", audience: "Mentors", expiresOn: day(10) });
    expect(res.status).toBe(201);
    createdId = res.body.data._id;
    expect(createdId).toMatch(/^AN\d+$/);
    expect(res.body.data.publishedOn).toBe(day(0));

    const cc = await CollegeCoordinator.findOne({ userId: "U003" }).lean();
    expect(res.body.data.publishedByCoordinatorId).toBe(cc._id);
    expect(await Announcement.findById(createdId).lean()).toBeTruthy();

    expect(await Notification.countDocuments({ userId: "U005" })).toBe(mentorUserCount + 1);
    expect(await Notification.countDocuments({ userId: "U019" })).toBe(studentNotifCount);
    // visible to mentors, hidden from students
    expect(ids(await list(mentor))).toContain(createdId);
    expect(ids(await list(student))).not.toContain(createdId);
  });

  test("POST by admin: publishedByCoordinatorId is null", async () => {
    const res = await create(admin, { title: "System notice", message: "Maintenance tonight", audience: "All" });
    expect(res.status).toBe(201);
    expect(res.body.data.publishedByCoordinatorId).toBeNull();
    expect(res.body.data.expiresOn).toBeNull();
  });

  test("PUT: 403 student, 400 empty body or bad id, 404 unknown, success changes the document", async () => {
    const put = (t, id, body) => request(app).put(`/api/announcements/${id}`).set(auth(t)).send(body);
    expect((await put(student, createdId, { title: "Changed" })).status).toBe(403);
    expect((await put(coordinator, createdId, {})).status).toBe(400);
    expect((await put(coordinator, "X1", { title: "Changed title" })).status).toBe(400);
    expect((await put(coordinator, createdId, { expiresOn: day(-2) })).status).toBe(400);
    expect((await put(coordinator, "AN999", { title: "Changed title" })).status).toBe(404);

    const ok = await put(admin, createdId, { title: "Mentor meeting moved" });
    expect(ok.status).toBe(200);
    expect(ok.body.data.title).toBe("Mentor meeting moved");
    expect((await Announcement.findById(createdId).lean()).title).toBe("Mentor meeting moved");
  });

  test("DELETE: 403 student, 400 bad id, success removes it, second delete 404", async () => {
    const del = (t, id) => request(app).delete(`/api/announcements/${id}`).set(auth(t));
    expect((await del(student, createdId)).status).toBe(403);
    expect((await del(coordinator, "X1")).status).toBe(400);
    expect((await del(coordinator, createdId)).status).toBe(200);
    expect(await Announcement.findById(createdId).lean()).toBeNull();
    expect((await del(coordinator, createdId)).status).toBe(404);
  });
});
