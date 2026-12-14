// Notifications (own only) and private file serving (ownership checks).
const fs = require("fs");
const path = require("path");
const request = require("supertest");
const app = require("../src/app");
const { Notification, Student, Certificate } = require("../src/models");
const { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters } = require("./helpers/testAuth");

suite("notifications and files", () => {
  let counters, ayesha, rohan, coordinator, mentor, admin, company, otherCompany;
  let notificationsOriginal, resumeOriginal;
  const resumePath = path.join(process.cwd(), "uploads", "resumes", "S1001.pdf");
  let createdResumeFile = false;
  const api = (method, url, token) => request(app)[method](url).set(bearer(token));

  beforeAll(async () => {
    await connect();
    counters = await snapshotCounters();
    [ayesha, rohan, coordinator, mentor, admin, company, otherCompany] = await Promise.all(
      ["ayesha.khan@aisc.edu", "rohan.mehta@aisc.edu", "khan.coordinator@aisc.edu", "sharma.faculty@aisc.edu", "ahmed.hod@aisc.edu", "rao@infotech.com", "karan@pixelcraft.design"].map(tokenFor)
    );
    notificationsOriginal = await Notification.find({}).lean();
    resumeOriginal = await Student.findById("S1001").lean();
    if (!fs.existsSync(resumePath)) {
      fs.mkdirSync(path.dirname(resumePath), { recursive: true });
      fs.writeFileSync(resumePath, "%PDF-1.4 test resume");
      createdResumeFile = true;
    }
  });

  afterAll(async () => {
    await Notification.deleteMany({});
    if (notificationsOriginal.length) await Notification.insertMany(notificationsOriginal);
    await Student.replaceOne({ _id: "S1001" }, resumeOriginal);
    if (createdResumeFile && fs.existsSync(resumePath)) fs.unlinkSync(resumePath);
    await restoreCounters(counters);
    await disconnect();
  });

  describe("notifications", () => {
    test("401 without a token", async () => {
      expect((await request(app).get("/api/notifications")).status).toBe(401);
      expect((await request(app).patch("/api/notifications/read-all")).status).toBe(401);
      expect((await request(app).patch("/api/notifications/N0001/read")).status).toBe(401);
    });

    test("list: only the caller's notifications, newest first, paginated, with unreadCount", async () => {
      const res = await api("get", "/api/notifications", coordinator);
      expect(res.status).toBe(200);
      const own = await Notification.find({ userId: "U003" }).lean();
      expect(res.body.data.total).toBe(own.length);
      expect(res.body.data.items.map((n) => n.id).sort()).toEqual(own.map((n) => n._id).sort());
      const times = res.body.data.items.map((n) => new Date(n.sentOn).getTime());
      expect([...times].sort((a, b) => b - a)).toEqual(times);
      expect(res.body.data.unreadCount).toBe(own.filter((n) => !n.isRead).length);

      const page = await api("get", "/api/notifications?limit=1&page=2", coordinator);
      expect(page.body.data.items).toHaveLength(own.length >= 2 ? 1 : 0);
      expect((await api("get", "/api/notifications?limit=500", coordinator)).status).toBe(400);
      expect((await api("get", "/api/notifications?page=0", coordinator)).status).toBe(400);
    });

    test("mark read: owner only (someone else gets 404), bad id 400", async () => {
      await Notification.updateOne({ _id: "N0001" }, { $set: { isRead: false } });
      expect((await api("patch", "/api/notifications/N0001/read", rohan)).status).toBe(404);
      expect((await Notification.findById("N0001").lean()).isRead).toBe(false);
      const res = await api("patch", "/api/notifications/N0001/read", ayesha);
      expect(res.status).toBe(200);
      expect(res.body.data.isRead).toBe(true);
      expect((await api("patch", "/api/notifications/abc/read", ayesha)).status).toBe(400);
      expect((await api("patch", "/api/notifications/N9999/read", ayesha)).status).toBe(404);
    });

    test("read-all marks only the caller's notifications", async () => {
      await Notification.updateMany({}, { $set: { isRead: false } });
      const res = await api("patch", "/api/notifications/read-all", coordinator);
      expect(res.status).toBe(200);
      expect(await Notification.countDocuments({ userId: "U003", isRead: false })).toBe(0);
      expect(await Notification.countDocuments({ userId: { $ne: "U003" }, isRead: false })).toBeGreaterThan(0);
    });
  });

  describe("GET /files/:folder/:name", () => {
    test("401 without a token", async () => {
      expect((await request(app).get("/api/files/resumes/S1001.pdf")).status).toBe(401);
    });

    test("unknown folder, unsafe names and unknown files are 404", async () => {
      expect((await api("get", "/api/files/secrets/S1001.pdf", admin)).status).toBe(404);
      expect((await api("get", "/api/files/resumes/..%2F..%2F.env", admin)).status).toBe(404);
      expect((await api("get", "/api/files/resumes/.env", admin)).status).toBe(404);
      expect((await api("get", "/api/files/resumes/nobody.pdf", admin)).status).toBe(404);
    });

    test("resume: owner, coordinator, admin, her mentor and the company she applied to may open it; another student and an unrelated company may not", async () => {
      const url = "/api/files/resumes/S1001.pdf";
      const owner = await api("get", url, ayesha);
      expect(owner.status).toBe(200);
      expect(owner.headers["content-type"]).toMatch(/application\/pdf/);
      expect(owner.headers["cache-control"]).toMatch(/no-store/);
      expect(owner.headers["x-content-type-options"]).toBe("nosniff");
      expect((await api("get", url, coordinator)).status).toBe(200);
      expect((await api("get", url, admin)).status).toBe(200);
      expect((await api("get", url, mentor)).status).toBe(200);
      expect((await api("get", url, company)).status).toBe(200);
      expect((await api("get", url, rohan)).status).toBe(403);
      expect((await api("get", url, otherCompany)).status).toBe(403);
    });

    test("a missing file on disk is a clean 404", async () => {
      if (fs.existsSync(resumePath)) fs.renameSync(resumePath, resumePath + ".bak");
      try {
        const res = await api("get", "/api/files/resumes/S1001.pdf", ayesha);
        expect(res.status).toBe(404);
        expect(res.body.code).toBe("FILE_MISSING");
      } finally {
        if (fs.existsSync(resumePath + ".bak")) fs.renameSync(resumePath + ".bak", resumePath);
      }
    });

    test("a proof is never open to a company that does not own it", async () => {
      expect((await api("get", "/api/files/proofs/C002.pdf", company)).status).toBe(403);
      expect((await api("get", "/api/files/proofs/C002.pdf", ayesha)).status).toBe(403);
    });

    test("certificates: the rule of the certificate service applies", async () => {
      const cert = await Certificate.findById("CERT-0001").lean();
      const res = await api("get", `/api/files/certificates/${cert._id}.pdf`, rohan);
      expect(res.status).toBe(403);
    });
  });
});
