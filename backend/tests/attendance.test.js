// OWNER: Sameer. Student attendance + dashboard. Scenarios S24 to S28, rules R10.
const request = require("supertest");
const app = require("../src/app");
const { Attendance, AssignedOJT } = require("../src/models");
const { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters } = require("./helpers/testAuth");
const { todayIST } = require("../src/utils/dates");

suite("student attendance", () => {
  let allCounters;
  let sana, imran, ayesha, kabir, rao;
  let originalPlacement, rejectedOriginal;
  const created = [];
  const post = (tok, body) => request(app).post("/api/attendance").set(bearer(tok)).send(body);

  beforeAll(async () => {
    await connect();
    allCounters = await snapshotCounters();
    [sana, imran, ayesha, kabir, rao] = await Promise.all(
      ["sana.iqbal@aisc.edu", "imran.baig@aisc.edu", "ayesha.khan@aisc.edu", "kabir.joshi@aisc.edu", "rao@infotech.com"].map(tokenFor)
    );
    originalPlacement = await AssignedOJT.findById("AJ003").lean();
    // far end date so the tests do not depend on today's date; 95 required hours => 3 hours left (68 approved + 24 pending)
    await AssignedOJT.updateOne({ _id: "AJ003" }, { $set: { startDate: "2026-11-02", endDate: "2099-12-31", requiredHours: 95 } });
    await Attendance.deleteMany({ assignedOjtId: "AJ003", date: todayIST() });
    rejectedOriginal = await Attendance.findOne({ assignedOjtId: "AJ003", date: "2026-11-16" }).lean();
  });

  afterAll(async () => {
    await Attendance.deleteMany({ _id: { $in: created } });
    if (rejectedOriginal) await Attendance.replaceOne({ _id: rejectedOriginal._id }, rejectedOriginal);
    await AssignedOJT.updateOne({ _id: "AJ003" }, { $set: { startDate: originalPlacement.startDate, endDate: originalPlacement.endDate, requiredHours: originalPlacement.requiredHours } });
    await restoreCounters(allCounters);
    await disconnect();
  });

  it("no token -> 401, company token -> 403", async () => {
    expect((await request(app).post("/api/attendance").send({})).status).toBe(401);
    expect((await post(rao, { status: "Present", hoursLogged: 4, taskNote: "x" })).status).toBe(403);
  });

  it("student without placement -> 404 NO_PLACEMENT", async () => {
    const res = await post(kabir, { status: "Present", hoursLogged: 4, taskNote: "work" });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NO_PLACEMENT");
  });

  it("S24: placement not started (Assigned) -> 409", async () => {
    const res = await post(ayesha, { status: "Present", hoursLogged: 4, taskNote: "work" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("OJT_NOT_STARTED");
  });

  it("invalid bodies -> 400 (date from client, half hours, absent with hours, missing note, hours above daily max)", async () => {
    expect((await post(sana, { status: "Present", hoursLogged: 4, taskNote: "w", date: "2026-01-01" })).status).toBe(400); // S26: client cannot send a date
    expect((await post(sana, { status: "Present", hoursLogged: 4.3, taskNote: "w" })).status).toBe(400);
    expect((await post(sana, { status: "Absent", hoursLogged: 4 })).status).toBe(400);
    expect((await post(sana, { status: "Present", hoursLogged: 4 })).status).toBe(400); // note required
    expect((await post(sana, { status: "Present", hoursLogged: 9, taskNote: "w" })).status).toBe(400); // above daily max 8
    expect((await post(sana, { status: "Half Day", hoursLogged: 6, taskNote: "w" })).status).toBe(400); // Half Day max 4
    expect((await post(sana, { status: "Sleeping", hoursLogged: 4, taskNote: "w" })).status).toBe(400);
  });

  it("S27: more hours than left -> 409 HOURS_EXCEEDED", async () => {
    const res = await post(sana, { status: "Present", hoursLogged: 8, taskNote: "too long" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("HOURS_EXCEEDED");
  });

  it("creates today's entry as Pending, blocks a second one (S25), edits it, blocks overflow on edit", async () => {
    const res = await post(sana, { status: "Present", hoursLogged: 3, taskNote: "Wrote unit tests" });
    expect(res.status).toBe(201);
    const e = res.body.data;
    created.push(e._id);
    expect(e.date).toBe(todayIST());
    expect(e.approvalStatus).toBe("Pending");
    expect(e.addedByCompany).toBe(false);

    const dup = await post(sana, { status: "Present", hoursLogged: 1, taskNote: "again" });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe("ALREADY_MARKED");

    const up = await request(app).put(`/api/attendance/${e._id}`).set(bearer(sana)).send({ hoursLogged: 2, taskNote: "Wrote tests" });
    expect(up.status).toBe(200);
    expect(up.body.data.hoursLogged).toBe(2);

    const over = await request(app).put(`/api/attendance/${e._id}`).set(bearer(sana)).send({ hoursLogged: 5 });
    expect(over.status).toBe(409);

    // someone else's entry (S38 style) -> 403
    expect((await request(app).put(`/api/attendance/${e._id}`).set(bearer(imran)).send({ hoursLogged: 1 })).status).toBe(403);
  });

  it("120 of 120 hours done -> every new entry is blocked (HOURS_COMPLETE)", async () => {
    const res = await post(imran, { status: "Present", hoursLogged: 1, taskNote: "extra" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("HOURS_COMPLETE");
  });

  it("PUT rules: approved entry 409, empty body 400, bad id 400, unknown id 404, rejected entry goes back to Pending (S28)", async () => {
    const approved = await Attendance.findOne({ assignedOjtId: "AJ003", approvalStatus: "Approved" }).lean();
    const r1 = await request(app).put(`/api/attendance/${approved._id}`).set(bearer(sana)).send({ hoursLogged: 4 });
    expect(r1.status).toBe(409);
    expect(r1.body.code).toBe("NOT_EDITABLE");
    expect((await request(app).put(`/api/attendance/${approved._id}`).set(bearer(sana)).send({})).status).toBe(400);
    expect((await request(app).put("/api/attendance/abc").set(bearer(sana)).send({ hoursLogged: 4 })).status).toBe(400);
    expect((await request(app).put("/api/attendance/64b7f0f0f0f0f0f0f0f0f0f0").set(bearer(sana)).send({ hoursLogged: 4 })).status).toBe(404);

    // rejected entry of 2026-11-16 (8 hours, "Task note is too short"): free up hours first, then correct it
    await Attendance.deleteMany({ _id: { $in: created } });
    created.length = 0;
    await AssignedOJT.updateOne({ _id: "AJ003" }, { $set: { requiredHours: 120 } });
    const fix = await request(app).put(`/api/attendance/${rejectedOriginal._id}`).set(bearer(sana)).send({ taskNote: "Fixed bug in the login module" });
    expect(fix.status).toBe(200);
    expect(fix.body.data.approvalStatus).toBe("Pending");
    expect(fix.body.data.rejectReason).toBeNull();
  });

  it("GET /attendance/mine returns summary + items with canEdit", async () => {
    const res = await request(app).get("/api/attendance/mine").set(bearer(sana));
    expect(res.status).toBe(200);
    const { summary, items, pagination } = res.body.data;
    expect(summary.approvedHours).toBe(68);
    expect(summary.requiredHours).toBe(120);
    expect(items.length).toBeGreaterThan(5);
    expect(items.find((i) => i.approvalStatus === "Approved").canEdit).toBe(false);
    expect(pagination.total).toBeGreaterThan(5);

    const filtered = await request(app).get("/api/attendance/mine?approvalStatus=Rejected").set(bearer(sana));
    expect(filtered.body.data.items.every((i) => i.approvalStatus === "Rejected")).toBe(true);
    expect((await request(app).get("/api/attendance/mine?approvalStatus=Nope").set(bearer(sana))).status).toBe(400);
    expect((await request(app).get("/api/attendance/mine?from=2026-13-40").set(bearer(sana))).status).toBe(400);
  });

  it("student without placement gets an empty list; dashboard works with and without placement", async () => {
    const empty = await request(app).get("/api/attendance/mine").set(bearer(kabir));
    expect(empty.status).toBe(200);
    expect(empty.body.data.items).toEqual([]);

    const d1 = await request(app).get("/api/students/me/dashboard").set(bearer(sana));
    expect(d1.status).toBe(200);
    expect(d1.body.data.placement.id).toBe("AJ003");
    expect(d1.body.data.hours.approved).toBe(68);
    expect(d1.body.data.diary.total).toBe(3);

    const d2 = await request(app).get("/api/students/me/dashboard").set(bearer(kabir));
    expect(d2.status).toBe(200);
    expect(d2.body.data.placement).toBeNull();
    expect(d2.body.data.applications.total).toBeGreaterThan(0);

    expect((await request(app).get("/api/students/me/dashboard").set(bearer(rao))).status).toBe(403);
    expect((await request(app).get("/api/students/me/dashboard")).status).toBe(401);
  });
});
