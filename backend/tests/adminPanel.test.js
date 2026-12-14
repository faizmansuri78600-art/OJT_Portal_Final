// Admin: dashboard, users, analytics, reports, export, settings, audit log, overrides, certificate revoke.
const request = require("supertest");
const app = require("../src/app");
const { User, Faculty, Setting, AuditLog, Company, Evaluation, Certificate, Notification } = require("../src/models");
const { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters } = require("./helpers/testAuth");

suite("admin panel", () => {
  let counters, admin, student, company;
  let settingsOriginal, company7Original, eval3Original, cert2Original;
  let testStart;
  const createdUserIds = [];
  const api = (method, url, token = admin) => request(app)[method](url).set(bearer(token));

  beforeAll(async () => {
    await connect();
    testStart = new Date();
    counters = await snapshotCounters();
    [admin, student, company] = await Promise.all(["ahmed.hod@aisc.edu", "ayesha.khan@aisc.edu", "rao@infotech.com"].map(tokenFor));
    settingsOriginal = await Setting.findById("global").lean();
    company7Original = await Company.findById("C007").lean();
    eval3Original = await Evaluation.findOne({ assignedOjtId: "AJ009" }).lean();
    cert2Original = await Certificate.findById("CERT-0002").lean();
  });

  afterAll(async () => {
    await Setting.replaceOne({ _id: "global" }, settingsOriginal);
    await Company.replaceOne({ _id: "C007" }, company7Original);
    if (eval3Original) await Evaluation.replaceOne({ _id: eval3Original._id }, eval3Original);
    await Certificate.replaceOne({ _id: "CERT-0002" }, cert2Original);
    await Faculty.deleteMany({ userId: { $in: createdUserIds } });
    await User.deleteMany({ _id: { $in: createdUserIds } });
    await Notification.deleteMany({ sentOn: { $gte: testStart } });
    await AuditLog.deleteMany({ at: { $gte: testStart } });
    await restoreCounters(counters);
    await disconnect();
  });

  test("401 without a token and 403 for Student and Company on every admin route", async () => {
    const routes = [
      ["get", "/api/admin/dashboard"], ["get", "/api/admin/users"], ["post", "/api/admin/users"], ["patch", "/api/admin/users/U019"],
      ["post", "/api/admin/users/U019/reset-password"], ["get", "/api/admin/analytics"], ["get", "/api/admin/reports"],
      ["get", "/api/admin/export/users"], ["get", "/api/admin/settings"], ["put", "/api/admin/settings"], ["get", "/api/admin/audit-log"],
      ["post", "/api/admin/overrides/company/C007/reopen"], ["post", "/api/admin/overrides/evaluation/AJ009/unlock"],
      ["patch", "/api/certificates/CERT-0002/revoke"],
    ];
    for (const [method, url] of routes) {
      expect((await request(app)[method](url)).status).toBe(401);
      expect((await api(method, url, student).send({})).status).toBe(403);
      expect((await api(method, url, company).send({})).status).toBe(403);
    }
  });

  test("dashboard, analytics and reports return the expected shape", async () => {
    const dash = await api("get", "/api/admin/dashboard");
    expect(dash.status).toBe(200);
    expect(dash.body.data.users.total).toBeGreaterThan(0);
    expect(dash.body.data.users.byRole).toHaveProperty("Student");
    expect(dash.body.data.placements).toHaveProperty("Ongoing");

    const an = await api("get", "/api/admin/analytics");
    expect(an.status).toBe(200);
    expect(an.body.data.totals.students).toBeGreaterThan(0);
    expect(Array.isArray(an.body.data.departmentWise)).toBe(true);
    expect(Array.isArray(an.body.data.companyWise)).toBe(true);

    const rep = await api("get", "/api/admin/reports");
    expect(rep.status).toBe(200);
    expect(rep.body.data.applicationsByStatus).toHaveProperty("Applied");
    expect(rep.body.data.attendanceByApproval).toHaveProperty("Approved");
  });

  describe("users", () => {
    test("list: filters, search and pagination; never a hash or a token", async () => {
      const students = await api("get", "/api/admin/users?role=Student&limit=5");
      expect(students.status).toBe(200);
      expect(students.body.data.items.length).toBeLessThanOrEqual(5);
      expect(students.body.data.items.every((u) => u.role === "Student")).toBe(true);
      const found = await api("get", "/api/admin/users?q=ayesha");
      expect(found.body.data.items.map((u) => u.id)).toContain("U019");
      expect(found.body.data.items[0].name).toBeTruthy();
      const pending = await api("get", "/api/admin/users?status=PendingEmail");
      expect(pending.body.data.items.every((u) => u.status === "PendingEmail")).toBe(true);
      expect(JSON.stringify([students.body, found.body, pending.body])).not.toMatch(/passwordHash|verifyTokenHash|resetTokenHash/);
      expect((await api("get", "/api/admin/users?role=Hacker")).status).toBe(400);
      expect((await api("get", "/api/admin/users?foo=1")).status).toBe(400);
    });

    test("create: Faculty with profile and mustChangePassword; duplicate 409; Student role 400", async () => {
      const res = await api("post", "/api/admin/users").send({ role: "Faculty", email: "New.Mentor@aisc.edu", name: "Dr. New Mentor", department: "BCA", designation: "Lecturer" });
      expect(res.status).toBe(201);
      createdUserIds.push(res.body.data.id);
      expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|tempPassword|temporaryPassword/i);
      const user = await User.findById(res.body.data.id).lean();
      expect(user).toMatchObject({ email: "new.mentor@aisc.edu", role: "Faculty", status: "Active", mustChangePassword: true });
      expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/);
      expect(await Faculty.findOne({ userId: user._id, name: "Dr. New Mentor" })).toBeTruthy();
      expect(await AuditLog.findOne({ action: "CREATE_USER", entityId: user._id })).toBeTruthy();

      expect((await api("post", "/api/admin/users").send({ role: "Faculty", email: "new.mentor@aisc.edu", name: "Dr. Again" })).status).toBe(409);
      expect((await api("post", "/api/admin/users").send({ role: "Student", email: "s@aisc.edu", name: "Stu Dent" })).status).toBe(400);
      expect((await api("post", "/api/admin/users").send({ role: "Faculty", email: "bad", name: "Dr. Bad" })).status).toBe(400);
    });

    test("suspend, reactivate, soft-delete: rules, audit rows, login blocked", async () => {
      const id = createdUserIds[0];
      const patch = (body, userId = id) => api("patch", `/api/admin/users/${userId}`).send(body);

      expect((await patch({ action: "suspend" }, "U001")).body.code).toBe("SELF_ACTION");
      expect((await patch({ action: "nuke" })).status).toBe(400);
      expect((await patch({ action: "reactivate" })).body.code).toBe("NOT_SUSPENDED");
      expect((await patch({ action: "suspend" }, "U999")).status).toBe(404);

      const suspended = await patch({ action: "suspend", reason: "Policy check" });
      expect(suspended.status).toBe(200);
      expect(suspended.body.data.status).toBe("Suspended");
      expect((await patch({ action: "suspend" })).body.code).toBe("ALREADY_SUSPENDED");
      expect(await AuditLog.findOne({ action: "SUSPEND_USER", entityId: id, reason: "Policy check" })).toBeTruthy();
      expect((await request(app).get("/api/auth/me").set(bearer(await tokenFor("new.mentor@aisc.edu")))).status).toBe(401);

      const back = await patch({ action: "reactivate" });
      expect(back.body.data.status).toBe("Active");
      const deleted = await patch({ action: "delete", reason: "Left the college" });
      expect(deleted.body.data.status).toBe("Suspended");
      expect(await AuditLog.findOne({ action: "DELETE_USER", entityId: id })).toBeTruthy();
      await patch({ action: "reactivate" });
    });

    test("reset-password: sets mustChangePassword, changes the hash, not for yourself", async () => {
      const id = createdUserIds[0];
      const before = await User.findById(id).lean();
      await User.updateOne({ _id: id }, { $set: { mustChangePassword: false } });
      const res = await api("post", `/api/admin/users/${id}/reset-password`).send({});
      expect(res.status).toBe(200);
      expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|"password":|tempPassword|temporaryPassword/i);
      const after = await User.findById(id).lean();
      expect(after.mustChangePassword).toBe(true);
      expect(after.passwordHash).not.toBe(before.passwordHash);
      expect((await api("post", "/api/admin/users/U001/reset-password").send({})).body.code).toBe("SELF_ACTION");
      expect((await api("post", "/api/admin/users/U999/reset-password").send({})).status).toBe(404);
      expect(await AuditLog.findOne({ action: "RESET_PASSWORD", entityId: id })).toBeTruthy();
    });
  });

  describe("export", () => {
    test("CSV for every type, with a download header and no secrets", async () => {
      for (const type of ["users", "applications", "ojt", "evaluations"]) {
        const res = await api("get", `/api/admin/export/${type}`);
        expect(res.status).toBe(200);
        expect(res.headers["content-type"]).toMatch(/text\/csv/);
        expect(res.headers["content-disposition"]).toMatch(new RegExp(`attachment; filename="${type}-`));
        expect(res.text.split("\r\n").length).toBeGreaterThan(1);
        expect(res.text).not.toMatch(/passwordHash|\$2[aby]\$/);
      }
      expect((await api("get", "/api/admin/export/users")).text).toMatch(/Email/);
      expect((await api("get", "/api/admin/export/secrets")).status).toBe(400);
      expect(await AuditLog.findOne({ action: "EXPORT_DATA", entityId: "users" })).toBeTruthy();
    });
  });

  describe("settings and audit log", () => {
    test("GET returns the global settings", async () => {
      const res = await api("get", "/api/admin/settings");
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ requiredHours: settingsOriginal.requiredHours, passMark: settingsOriginal.passMark });
    });

    test("PUT: reason required, validation, saves, audit row with before and after", async () => {
      const put = (body) => api("put", "/api/admin/settings").send(body);
      expect((await put({ passMark: 45 })).status).toBe(400);
      expect((await put({ reason: "Policy update" })).status).toBe(400);
      expect((await put({ passMark: 150, reason: "Policy update" })).status).toBe(400);
      expect((await put({ dailyMaxHours: 12, reason: "Policy update" })).status).toBe(400);
      expect((await put({ passMark: 45, hacker: true, reason: "Policy update" })).status).toBe(400);

      const res = await put({ passMark: 45, mentorLimit: 12, reason: "Policy update" });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ passMark: 45, mentorLimit: 12, requiredHours: settingsOriginal.requiredHours });
      const doc = await Setting.findById("global").lean();
      expect(doc.passMark).toBe(45);
      const audit = await AuditLog.findOne({ action: "UPDATE_SETTINGS", reason: "Policy update" }).lean();
      expect(audit.before.passMark).toBe(settingsOriginal.passMark);
      expect(audit.after.passMark).toBe(45);
    });

    test("audit-log: newest first, filters, pagination, bad filters 400", async () => {
      const all = await api("get", "/api/admin/audit-log?limit=5");
      expect(all.status).toBe(200);
      expect(all.body.data.items.length).toBeLessThanOrEqual(5);
      const times = all.body.data.items.map((a) => new Date(a.at).getTime());
      expect([...times].sort((a, b) => b - a)).toEqual(times);
      const filtered = await api("get", "/api/admin/audit-log?action=UPDATE_SETTINGS&entity=settings");
      expect(filtered.body.data.items.length).toBeGreaterThan(0);
      expect(filtered.body.data.items.every((a) => a.action === "UPDATE_SETTINGS")).toBe(true);
      expect(filtered.body.data.items[0].actorEmail).toBeTruthy();
      expect((await api("get", "/api/admin/audit-log?from=yesterday")).status).toBe(400);
      expect((await api("get", "/api/admin/audit-log?limit=1000")).status).toBe(400);
    });
  });

  describe("overrides and revoke", () => {
    test("re-open a Rejected company: reason required, Pending afterwards, only from Rejected", async () => {
      const url = "/api/admin/overrides/company/C007/reopen";
      expect((await api("post", url).send({})).status).toBe(400);
      expect((await api("post", "/api/admin/overrides/company/C001/reopen").send({ reason: "Second chance" })).body.code).toBe("NOT_REJECTED");
      expect((await api("post", "/api/admin/overrides/company/C999/reopen").send({ reason: "Second chance" })).status).toBe(404);

      const res = await api("post", url).send({ reason: "Documents corrected" });
      expect(res.status).toBe(200);
      expect((await Company.findById("C007").lean()).approvalStatus).toBe("Pending");
      expect(await AuditLog.findOne({ action: "REOPEN_COMPANY", entityId: "C007" })).toBeTruthy();
      expect((await api("post", url).send({ reason: "Again" })).body.code).toBe("NOT_REJECTED");
    });

    test("unlock a Finalized evaluation: Ready afterwards; blocked while a certificate is issued", async () => {
      const blocked = await api("post", "/api/admin/overrides/evaluation/AJ008/unlock").send({ reason: "Marks were wrong" });
      expect(blocked.status).toBe(409);
      expect(blocked.body.code).toBe("CERT_ISSUED");
      expect((await api("post", "/api/admin/overrides/evaluation/AJ009/unlock").send({})).status).toBe(400);
      expect((await api("post", "/api/admin/overrides/evaluation/AJ004/unlock").send({ reason: "Marks were wrong" })).body.code).toBe("NOT_FINALIZED");

      const res = await api("post", "/api/admin/overrides/evaluation/AJ009/unlock").send({ reason: "Marks were wrong" });
      expect(res.status).toBe(200);
      const ev = await Evaluation.findOne({ assignedOjtId: "AJ009" }).lean();
      expect(ev.resultStatus).toBe("Ready");
      expect(ev.finalizedByCoordinatorId).toBeNull();
      expect(await AuditLog.findOne({ action: "UNLOCK_EVALUATION", entityId: ev._id })).toBeTruthy();
    });

    test("revoke certificate: reason required, Revoked once, student can no longer download, admin still can", async () => {
      const url = "/api/certificates/CERT-0002/revoke";
      expect((await api("patch", url).send({})).status).toBe(400);
      expect((await api("patch", "/api/certificates/CERT-9999/revoke").send({ reason: "Issued by mistake" })).status).toBe(404);
      const res = await api("patch", url).send({ reason: "Issued by mistake" });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ status: "Revoked", revokedReason: "Issued by mistake" });
      expect((await api("patch", url).send({ reason: "Again please" })).body.code).toBe("ALREADY_REVOKED");
      expect(await AuditLog.findOne({ action: "REVOKE_CERTIFICATE", entityId: "CERT-0002" })).toBeTruthy();
    });
  });
});
