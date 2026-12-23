// Auth (register, login, verify, forgot / reset, me, change-password, logout). Seeded password: Test@1234
const crypto = require("crypto");
const request = require("supertest");
const app = require("../src/app");
const { User, Student, Company, CompanyCoordinator } = require("../src/models");
const { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters } = require("./helpers/testAuth");

const PASSWORD = "Test@1234";
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const TOKEN = "a1".repeat(32); // 64 hex characters, injected straight into the database

suite("auth", () => {
  let counters, mentorOriginal;
  const createdUserIds = [];
  const login = (email, password = PASSWORD) => request(app).post("/api/auth/login").send({ email, password });

  beforeAll(async () => {
    await connect();
    counters = await snapshotCounters();
    mentorOriginal = await User.findOne({ email: "meera.faculty@aisc.edu" }).lean();
  });

  afterAll(async () => {
    await User.replaceOne({ _id: mentorOriginal._id }, mentorOriginal);
    await Student.deleteMany({ userId: { $in: createdUserIds } });
    const coordinators = await CompanyCoordinator.find({ userId: { $in: createdUserIds } }).lean();
    await Company.deleteMany({ _id: { $in: coordinators.map((c) => c.companyId) } });
    await CompanyCoordinator.deleteMany({ userId: { $in: createdUserIds } });
    await User.deleteMany({ _id: { $in: createdUserIds } });
    await restoreCounters(counters);
    await disconnect();
  });

  describe("POST /auth/login", () => {
    test("200 with token and user (name from the profile), no hash in the body", async () => {
      const res = await login("ahmed.hod@aisc.edu");
      expect(res.status).toBe(200);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({ id: "U001", role: "Administrator", email: "ahmed.hod@aisc.edu", mustChangePassword: false });
      expect(res.body.data.user.name).toBeTruthy();
      expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    });

    test("email is case insensitive", async () => {
      expect((await login("AHMED.HOD@aisc.edu")).status).toBe(200);
    });

    test("401 with the same generic message for a wrong password and an unknown email", async () => {
      const wrong = await login("ahmed.hod@aisc.edu", "Wrong@1234");
      const unknown = await login("nobody@aisc.edu");
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body.message).toBe("Invalid email or password");
      expect(unknown.body.message).toBe(wrong.body.message);
    });

    test("403 when the email is not verified yet", async () => {
      const res = await login("omar.farooqui@aisc.edu");
      expect(res.status).toBe(403);
      expect(res.body.code).toBe("EMAIL_NOT_VERIFIED");
    });

    test("400 for missing fields and unknown fields", async () => {
      expect((await request(app).post("/api/auth/login").send({})).status).toBe(400);
      expect((await request(app).post("/api/auth/login").send({ email: "a@b.com", password: "x", role: "Administrator" })).status).toBe(400);
    });
  });

  describe("me, logout, change-password", () => {
    test("GET /auth/me: 401 without token, 200 with the profile", async () => {
      expect((await request(app).get("/api/auth/me")).status).toBe(401);
      const res = await request(app).get("/api/auth/me").set(bearer(await tokenFor("ayesha.khan@aisc.edu")));
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ id: "U019", role: "Student" });
      expect(res.body.data.profile.rollNumber).toBeTruthy();
      expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
    });

    test("company user gets the company summary", async () => {
      const res = await request(app).get("/api/auth/me").set(bearer(await tokenFor("rao@infotech.com")));
      expect(res.status).toBe(200);
      expect(res.body.data.profile.company.approvalStatus).toBe("Approved");
    });

    test("POST /auth/logout: 401 without token, 200 with token", async () => {
      expect((await request(app).post("/api/auth/logout")).status).toBe(401);
      expect((await request(app).post("/api/auth/logout").set(bearer(await tokenFor("ayesha.khan@aisc.edu")))).status).toBe(200);
    });

    test("mustChangePassword blocks other routes until the password is changed", async () => {
      const first = await login("meera.faculty@aisc.edu");
      expect(first.body.data.user.mustChangePassword).toBe(true);
      const token = first.body.data.token;
      const blocked = await request(app).get("/api/mentor/dashboard").set(bearer(token));
      expect(blocked.status).toBe(403);
      expect(blocked.body.code).toBe("PASSWORD_CHANGE_REQUIRED");

      const change = (body) => request(app).post("/api/auth/change-password").set(bearer(token)).send(body);
      expect((await change({ oldPassword: "Wrong@1234", newPassword: "Newpass123" })).status).toBe(400);
      expect((await change({ oldPassword: PASSWORD, newPassword: "short1" })).status).toBe(400);
      expect((await change({ oldPassword: PASSWORD, newPassword: "onlyletters" })).status).toBe(400);
      expect((await change({ oldPassword: PASSWORD, newPassword: PASSWORD })).body.code).toBe("SAME_PASSWORD");
      expect((await change({ oldPassword: PASSWORD, newPassword: "Newpass123" })).status).toBe(200);

      const user = await User.findById(mentorOriginal._id).lean();
      expect(user.mustChangePassword).toBe(false);
      expect((await login("meera.faculty@aisc.edu", PASSWORD)).status).toBe(401);
      expect((await login("meera.faculty@aisc.edu", "Newpass123")).status).toBe(200);
    });
  });

  describe("register and verify", () => {
    const student = { role: "Student", email: "New.Student@aisc.edu", password: "Pass1234", name: "New Student", rollNumber: "TST-001", department: "BCA" };

    test("student: 201, account is PendingEmail with a hashed password and a verify token hash", async () => {
      const res = await request(app).post("/api/auth/register").send(student);
      expect(res.status).toBe(201);
      createdUserIds.push(res.body.data.id);
      const user = await User.findById(res.body.data.id).lean();
      expect(user).toMatchObject({ email: "new.student@aisc.edu", role: "Student", status: "PendingEmail", emailVerified: false });
      expect(user.passwordHash).not.toBe(student.password);
      expect(user.verifyTokenHash).toHaveLength(64);
      const profile = await Student.findOne({ userId: user._id }).lean();
      expect(profile).toMatchObject({ rollNumber: "TST-001", verificationStatus: "Pending", isVerified: false });
      expect((await login(student.email, student.password)).status).toBe(403); // right password, email not verified yet
    });

    test("409 for a duplicate email and a duplicate roll number", async () => {
      expect((await request(app).post("/api/auth/register").send(student)).status).toBe(409);
      const roll = (await Student.findOne({}).lean()).rollNumber;
      const dup = await request(app).post("/api/auth/register").send({ ...student, email: "other.student@aisc.edu", rollNumber: roll });
      expect(dup.status).toBe(409);
      expect(await User.exists({ email: "other.student@aisc.edu" })).toBeNull();
    });

    test("400 for a role outside the whitelist, a weak password and fields of the other role", async () => {
      const post = (body) => request(app).post("/api/auth/register").send(body);
      expect((await post({ ...student, email: "x1@aisc.edu", rollNumber: "TST-X1", role: "Administrator" })).status).toBe(400);
      expect((await post({ ...student, email: "x2@aisc.edu", rollNumber: "TST-X2", password: "alllowercase" })).status).toBe(400);
      expect((await post({ ...student, email: "x3@aisc.edu", rollNumber: "TST-X3", companyName: "Acme" })).status).toBe(400);
    });

    test("company: user + company (Pending) + coordinator are created together", async () => {
      const res = await request(app).post("/api/auth/register").send({
        role: "CompanyCoordinator", email: "new.company@acme.test", password: "Pass1234", name: "Acme Owner", companyName: "Acme Test Pvt Ltd", city: "Pune",
      });
      expect(res.status).toBe(201);
      createdUserIds.push(res.body.data.id);
      const coordinator = await CompanyCoordinator.findOne({ userId: res.body.data.id }).lean();
      const company = await Company.findById(coordinator.companyId).lean();
      expect(company).toMatchObject({ companyName: "Acme Test Pvt Ltd", approvalStatus: "Pending", isVerified: false });
    });

    test("verify-email: bad token 400, valid token activates once, expired token 400", async () => {
      const userId = createdUserIds[0];
      expect((await request(app).get("/api/auth/verify-email/not-a-token")).status).toBe(400);
      expect((await request(app).get(`/api/auth/verify-email/${TOKEN}`)).status).toBe(400);

      await User.updateOne({ _id: userId }, { $set: { verifyTokenHash: sha(TOKEN), verifyTokenExpiresAt: new Date(Date.now() - 1000) } });
      expect((await request(app).get(`/api/auth/verify-email/${TOKEN}`)).status).toBe(400);

      await User.updateOne({ _id: userId }, { $set: { verifyTokenHash: sha(TOKEN), verifyTokenExpiresAt: new Date(Date.now() + 3600 * 1000) } });
      expect((await request(app).get(`/api/auth/verify-email/${TOKEN}`)).status).toBe(200);
      const user = await User.findById(userId).lean();
      expect(user).toMatchObject({ status: "Active", emailVerified: true });
      expect(user.verifyTokenHash).toBeUndefined();
      expect((await request(app).get(`/api/auth/verify-email/${TOKEN}`)).status).toBe(400);
      expect((await login("new.student@aisc.edu", "Pass1234")).status).toBe(200);
    });

    test("resend-verification answers the same for known and unknown emails", async () => {
      const a = await request(app).post("/api/auth/resend-verification").send({ email: "omar.farooqui@aisc.edu" });
      const b = await request(app).post("/api/auth/resend-verification").send({ email: "nobody@aisc.edu" });
      expect(a.status).toBe(200);
      expect(b.status).toBe(200);
      expect(b.body.message).toBe(a.body.message);
      const omar = await User.findOne({ email: "omar.farooqui@aisc.edu" }).lean();
      expect(omar.verifyTokenHash).toHaveLength(64);
      await User.updateOne({ _id: omar._id }, { $unset: { verifyTokenHash: "", verifyTokenExpiresAt: "" } });
    });
  });

  describe("forgot and reset password", () => {
    test("forgot-password: same answer for any email; a token is stored only for an active account", async () => {
      const known = await request(app).post("/api/auth/forgot-password").send({ email: "new.student@aisc.edu" });
      const unknown = await request(app).post("/api/auth/forgot-password").send({ email: "nobody@aisc.edu" });
      expect(known.status).toBe(200);
      expect(unknown.body.message).toBe(known.body.message);
      const user = await User.findById(createdUserIds[0]).lean();
      expect(user.resetTokenHash).toHaveLength(64);
      expect(user.resetTokenExpiresAt.getTime()).toBeGreaterThan(Date.now());
    });

    test("reset-password: one-time token, rules enforced, old password stops working", async () => {
      const userId = createdUserIds[0];
      const reset = (token, newPassword) => request(app).post("/api/auth/reset-password").send({ token, newPassword });
      expect((await reset("zz".repeat(32), "Another123")).status).toBe(400);

      await User.updateOne({ _id: userId }, { $set: { resetTokenHash: sha(TOKEN), resetTokenExpiresAt: new Date(Date.now() - 1000) } });
      expect((await reset(TOKEN, "Another123")).status).toBe(400);

      await User.updateOne({ _id: userId }, { $set: { resetTokenHash: sha(TOKEN), resetTokenExpiresAt: new Date(Date.now() + 600 * 1000) } });
      expect((await reset(TOKEN, "weak")).status).toBe(400);
      expect((await reset(TOKEN, "Another123")).status).toBe(200);
      expect((await reset(TOKEN, "Third12345")).status).toBe(400);
      expect((await login("new.student@aisc.edu", "Pass1234")).status).toBe(401);
      expect((await login("new.student@aisc.edu", "Another123")).status).toBe(200);
    });
  });
});
