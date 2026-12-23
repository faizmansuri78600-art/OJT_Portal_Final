// Run on the *_test database only. After the run: npm run db:reset-test
// Tokens are created directly with generateToken, so these tests do not need /auth/login (Junaid) yet.
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { loadEnv } = require("../src/config/env");
const generateToken = require("../src/utils/generateToken");
const { ROLES } = require("../src/constants/roles");

const tokenFor = (userId, role) => generateToken({ _id: userId, role }, loadEnv().jwtSecret, "1h");

const PDF = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n");
const EXE = Buffer.from("MZ\x90\x00\x03\x00\x00\x00fake-exe-bytes");
const DOCX = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("fake-docx-body")]);

describe("Student profile (Step 1)", () => {
  let ayesha; // S1001 Verified, has resume
  let meera; // S1012 Verified, NO resume
  let sameer; // S1013 Pending
  let hina; // S1014 Rejected
  let company; // CC01 (wrong role)

  beforeAll(async () => {
    // app.js does not connect to the database (only server.js does), so the test connects itself.
    await mongoose.connect(loadEnv().mongoUri, { serverSelectionTimeoutMS: 10000 });
    if (!mongoose.connection.name.endsWith("_test")) {
      throw new Error(`Refusing to run: database "${mongoose.connection.name}" does not end with _test`);
    }
    ayesha = tokenFor("U019", ROLES.STUDENT);
    meera = tokenFor("U030", ROLES.STUDENT);
    sameer = tokenFor("U031", ROLES.STUDENT);
    hina = tokenFor("U032", ROLES.STUDENT);
    company = tokenFor("U010", ROLES.COMPANY);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  const get = (token) => request(app).get("/api/students/me").set("Authorization", `Bearer ${token}`);
  const put = (token, body) => request(app).put("/api/students/me").set("Authorization", `Bearer ${token}`).send(body);
  const resume = (token) => request(app).post("/api/students/me/resume").set("Authorization", `Bearer ${token}`);

  describe("GET /api/students/me", () => {
    test("401 without token", async () => {
      expect((await request(app).get("/api/students/me")).status).toBe(401);
    });

    test("403 for a Company token", async () => {
      expect((await get(company)).status).toBe(403);
    });

    test("200 own profile, allow-listed fields only", async () => {
      const res = await get(ayesha);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe("S1001");
      expect(res.body.data.email).toBe("ayesha.khan@aisc.edu");
      expect(res.body.data.rollNumber).toBe("BCA23-001");
      expect(res.body.data).not.toHaveProperty("userId");
      expect(res.body.data).not.toHaveProperty("verifiedByCoordinatorId");
      expect(JSON.stringify(res.body)).not.toContain("uploads/");
      expect(res.body.data.resumeUrl).toBe("/files/resumes/S1001.pdf");
      expect(res.body.data.missingProfileFields).toEqual([]);
    });

    test("S11: student without resume lists resumeUrl as missing", async () => {
      const res = await get(meera);
      expect(res.status).toBe(200);
      expect(res.body.data.resumeUrl).toBeNull();
      expect(res.body.data.missingProfileFields).toContain("resumeUrl");
    });

    test("Rejected student sees the reason (S10 data)", async () => {
      const res = await get(hina);
      expect(res.body.data.verificationStatus).toBe("Rejected");
      expect(res.body.data.rejectReason).toMatch(/Roll number/);
    });
  });

  describe("PUT /api/students/me", () => {
    test("401 without token", async () => {
      expect((await request(app).put("/api/students/me").send({ phone: "9876543210" })).status).toBe(401);
    });

    test("403 for a Company token", async () => {
      expect((await put(company, { phone: "9876543210" })).status).toBe(403);
    });

    test("400 when the client sends protected fields", async () => {
      for (const body of [
        { isVerified: true },
        { verificationStatus: "Verified" },
        { verifiedByCoordinatorId: "CG01" },
        { rollNumber: "BCA23-999" },
        { resumeUrl: "uploads/resumes/x.pdf" },
        { userId: "U001" },
        { _id: "S1002", name: "Hacker" },
      ]) {
        const res = await put(ayesha, body);
        expect(res.status).toBe(400);
      }
    });

    test("400 on invalid values and empty body", async () => {
      expect((await put(ayesha, { cgpa: 55 })).status).toBe(400);
      expect((await put(ayesha, { cgpa: -1 })).status).toBe(400);
      expect((await put(ayesha, { phone: "abc" })).status).toBe(400);
      expect((await put(ayesha, { skills: "Java" })).status).toBe(400);
      expect((await put(ayesha, { name: "A" })).status).toBe(400);
      expect((await put(ayesha, {})).status).toBe(400);
    });

    test("TC-D05: whole number cgpa 8 is accepted", async () => {
      const res = await put(ayesha, { cgpa: 8 });
      expect(res.status).toBe(200);
      expect(res.body.data.cgpa).toBe(8);
    });

    test("200 updates only the own record", async () => {
      const res = await put(ayesha, { phone: "9876543210", skills: ["Java", "React"], year: "Third Year" });
      expect(res.status).toBe(200);
      expect(res.body.data.phone).toBe("9876543210");
      expect(res.body.data.skills).toEqual(["Java", "React"]);
      expect((await get(ayesha)).body.data.phone).toBe("9876543210");
      expect((await get(meera)).body.data.phone).toBe("9876500012");
    });

    test("department is locked after Verified, free while Pending", async () => {
      const locked = await put(ayesha, { department: "MCA" });
      expect(locked.status).toBe(403);
      expect(locked.body.code).toBe("FIELD_LOCKED");

      const sameValue = await put(ayesha, { department: "BCA" });
      expect(sameValue.status).toBe(200);

      const pending = await put(sameer, { department: "BCA Science" });
      expect(pending.status).toBe(200);
      expect(pending.body.data.verificationStatus).toBe("Pending");
    });

    test("Pending student can fill the profile but stays Pending", async () => {
      const res = await put(sameer, { skills: ["Linux", "Networking", "Bash"] });
      expect(res.status).toBe(200);
      expect(res.body.data.isVerified).toBe(false);
    });
  });

  describe("POST /api/students/me/resume", () => {
    test("401 without token", async () => {
      const res = await request(app).post("/api/students/me/resume").attach("file", PDF, "cv.pdf");
      expect(res.status).toBe(401);
    });

    test("403 for a Company token", async () => {
      expect((await resume(company).attach("file", PDF, "cv.pdf")).status).toBe(403);
    });

    test("400 when no file is sent", async () => {
      const res = await resume(meera);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("NO_FILE");
    });

    test("TC-X04: .exe is rejected", async () => {
      const res = await resume(meera).attach("file", EXE, "virus.exe");
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("FILE_TYPE");
    });

    test("an exe renamed to .pdf is rejected (bytes are checked)", async () => {
      const res = await resume(meera).attach("file", EXE, "cv.pdf");
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_FILE_TYPE");
    });

    test("TC-X04: a file over 5 MB is rejected", async () => {
      const big = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(6 * 1024 * 1024)]);
      const res = await resume(meera).attach("file", big, "big.pdf");
      expect(res.status).toBe(413);
      expect(res.body.code).toBe("FILE_TOO_LARGE");
    });

    test("wrong form field name gives a clear 400", async () => {
      const res = await resume(meera).attach("resume", PDF, "cv.pdf");
      expect(res.status).toBe(400);
    });

    test("200 valid PDF, then the profile has a resume (S11 resolved)", async () => {
      const res = await resume(meera).attach("file", PDF, "cv.pdf");
      expect(res.status).toBe(200);
      expect(res.body.data.hasResume).toBe(true);
      expect(res.body.data.resumeUrl).toMatch(/^\/files\/resumes\/[0-9a-f]{32}\.pdf$/);

      const me = await get(meera);
      expect(me.body.data.missingProfileFields).not.toContain("resumeUrl");
      expect(JSON.stringify(me.body)).not.toContain("uploads/");
    });

    test("200 valid DOCX replaces the previous resume", async () => {
      const first = await resume(meera).attach("file", PDF, "cv.pdf");
      const second = await resume(meera).attach("file", DOCX, "cv.docx");
      expect(second.status).toBe(200);
      expect(second.body.data.resumeUrl).not.toBe(first.body.data.resumeUrl);
      expect(second.body.data.resumeUrl).toMatch(/\.docx$/);
    });
  });
});
