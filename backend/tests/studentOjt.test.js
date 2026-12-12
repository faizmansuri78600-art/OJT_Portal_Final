// Run on the *_test database only. Read-only.
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { loadEnv } = require("../src/config/env");
const generateToken = require("../src/utils/generateToken");
const { ROLES } = require("../src/constants/roles");

const tokenFor = (userId, role) => generateToken({ _id: userId, role }, loadEnv().jwtSecret, "1h");

describe("My OJT (Step 3)", () => {
  let ayesha, sana, imran, aman, fatima, kabir, rao;

  beforeAll(async () => {
    await mongoose.connect(loadEnv().mongoUri, { serverSelectionTimeoutMS: 10000 });
    if (!mongoose.connection.name.endsWith("_test")) {
      throw new Error(`Refusing to run: database "${mongoose.connection.name}" does not end with _test`);
    }
    ayesha = tokenFor("U019", ROLES.STUDENT); // S1001 AJ001 Assigned
    sana = tokenFor("U021", ROLES.STUDENT); // S1003 AJ003 Ongoing, 68 approved / 24 pending hours
    imran = tokenFor("U022", ROLES.STUDENT); // S1004 AJ004 Ongoing, 120/120 hours
    aman = tokenFor("U025", ROLES.STUDENT); // S1007 AJ007 Completed
    fatima = tokenFor("U028", ROLES.STUDENT); // S1010 AJ010 Terminated
    kabir = tokenFor("U029", ROLES.STUDENT); // S1011 no placement
    rao = tokenFor("U010", ROLES.COMPANY);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  const mine = (token) => request(app).get("/api/ojt/mine").set("Authorization", `Bearer ${token}`);

  test("401 without token, 403 for a Company token", async () => {
    expect((await request(app).get("/api/ojt/mine")).status).toBe(401);
    expect((await mine(rao)).status).toBe(403);
  });

  test("Assigned placement: company, mentor with contact, no dates or supervisor yet", async () => {
    const res = await mine(ayesha);
    expect(res.status).toBe(200);
    const { current } = res.body.data;
    expect(current).toMatchObject({
      id: "AJ001", status: "Assigned", requiredHours: 120, startDate: null, endDate: null, supervisor: null,
      company: { id: "C001" },
      mentor: { id: "F001", name: "Dr. Sharma", email: "sharma.faculty@aisc.edu" },
      hours: { approved: 0, pending: 0, required: 120, remaining: 120, percent: 0 },
    });
    expect(current.opportunity).toMatchObject({ id: "O0001", title: expect.any(String) });
    expect(res.body.data.awaitingAssignment).toBeNull();
    expect(res.body.data.past).toEqual([]);
  });

  test("Ongoing placement: supervisor, dates and hours progress (approved vs pending)", async () => {
    const { current } = (await mine(sana)).body.data;
    expect(current).toMatchObject({
      id: "AJ003", status: "Ongoing", startDate: "2026-11-02", endDate: "2027-01-29",
      supervisor: { id: "CC03", name: "Mr. Karan Seth", email: "karan@pixelcraft.design" },
      hours: { approved: 68, pending: 24, required: 120, remaining: 52, percent: 57 },
    });
  });

  test("120 approved hours: 100 percent and nothing remaining", async () => {
    const { current } = (await mine(imran)).body.data;
    expect(current.hours).toEqual({ approved: 120, pending: 0, required: 120, remaining: 0, percent: 100 });
  });

  test("Completed placement is shown when there is no active one", async () => {
    const { current, past } = (await mine(aman)).body.data;
    expect(current).toMatchObject({ id: "AJ007", status: "Completed" });
    expect(current.hours.percent).toBe(100);
    expect(past).toEqual([]);
  });

  test("Terminated placement shows the reason", async () => {
    const { current } = (await mine(fatima)).body.data;
    expect(current).toMatchObject({ id: "AJ010", status: "Terminated", terminateReason: "Absent without notice for two weeks" });
  });

  test("a student without a placement gets empty data, not an error", async () => {
    const res = await mine(kabir);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ current: null, awaitingAssignment: null, past: [] });
  });

  test("no internal fields leak", async () => {
    const text = JSON.stringify((await mine(sana)).body);
    for (const bad of ["userId", "passwordHash", "assignedByCoordinatorId", "facultyId", "supervisorId", "mentorHistory"]) {
      expect(text).not.toContain(bad);
    }
  });
});
