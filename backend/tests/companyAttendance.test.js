// OWNER: Sameer. Company side of attendance. Scenarios S25 to S28, S23, rule R12.
const request = require("supertest");
const app = require("../src/app");
const { Attendance, AssignedOJT, Notification } = require("../src/models");
const { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters } = require("./helpers/testAuth");
const { todayIST, addDays } = require("../src/utils/dates");

suite("company attendance approval", () => {
  let allCounters;
  let rao, priya, ravi;
  let placement;
  const createdEntries = [];
  const testStart = new Date();
  let pending1;

  beforeAll(async () => {
    await connect();
    allCounters = await snapshotCounters();
    [rao, priya, ravi] = await Promise.all(["rao@infotech.com", "priya@nexawave.com", "ravi.patil@aisc.edu"].map(tokenFor));
    placement = await AssignedOJT.findById("AJ006").lean();
    await AssignedOJT.updateOne({ _id: "AJ006" }, { $set: { startDate: "2026-11-16", endDate: "2099-12-31" } });
    pending1 = await Attendance.findOne({ assignedOjtId: "AJ006", date: "2026-11-19" }).lean();
  });

  afterAll(async () => {
    await Attendance.deleteMany({ _id: { $in: createdEntries } });
    await Attendance.replaceOne({ _id: pending1._id }, pending1);
    await AssignedOJT.replaceOne({ _id: "AJ006" }, placement);
    await Notification.deleteMany({ type: { $in: ["AttendanceRejected", "AttendanceAdded"] }, sentOn: { $gte: testStart } });
    await restoreCounters(allCounters);
    await disconnect();
  });

  it("lists only pending entries of the company's own placements, grouped by student", async () => {
    const res = await request(app).get("/api/company/attendance").set(bearer(rao));
    expect(res.status).toBe(200);
    const { groups, count } = res.body.data;
    expect(count).toBe(2);
    expect(groups).toHaveLength(1);
    expect(groups[0].placementId).toBe("AJ006");
    expect(groups[0].studentName).toBe("Ravi Patil");
    expect(groups[0].entries.every((e) => e.approvalStatus === "Pending")).toBe(true);
  });

  it("access control: no token 401, student 403, other company cannot see or filter this placement", async () => {
    expect((await request(app).get("/api/company/attendance")).status).toBe(401);
    expect((await request(app).get("/api/company/attendance").set(bearer(ravi))).status).toBe(403);
    const other = await request(app).get("/api/company/attendance").set(bearer(priya));
    expect(other.status).toBe(200);
    expect(other.body.data.groups).toEqual([]);
    expect((await request(app).get("/api/company/attendance?ojtId=AJ006").set(bearer(priya))).status).toBe(403);
    expect((await request(app).get("/api/company/attendance?approvalStatus=Nope").set(bearer(rao))).status).toBe(400);
  });

  it("review: reason required for reject (R12), reject notifies the student, second review is 409, foreign company 403", async () => {
    const id = pending1._id;
    const url = `/api/company/attendance/${id}`;
    expect((await request(app).patch(url).set(bearer(rao)).send({ action: "reject" })).status).toBe(400);
    expect((await request(app).patch(url).set(bearer(rao)).send({ action: "approve", reason: "x" })).status).toBe(400);
    expect((await request(app).patch(url).set(bearer(rao)).send({ action: "delete" })).status).toBe(400);
    expect((await request(app).patch(url).set(bearer(priya)).send({ action: "approve" })).status).toBe(403);
    expect((await request(app).patch("/api/company/attendance/64b7f0f0f0f0f0f0f0f0f0f0").set(bearer(rao)).send({ action: "approve" })).status).toBe(404);

    const rej = await request(app).patch(url).set(bearer(rao)).send({ action: "reject", reason: "Hours do not match the supervisor log" });
    expect(rej.status).toBe(200);
    expect(rej.body.data.approvalStatus).toBe("Rejected");
    expect(rej.body.data.rejectReason).toMatch(/supervisor log/);
    expect(rej.body.data.approvedByCoordinatorId).toBe("CC01");
    const note = await Notification.findOne({ userId: "U024", type: "AttendanceRejected", sentOn: { $gte: testStart } }).lean();
    expect(note).toBeTruthy();

    const again = await request(app).patch(url).set(bearer(rao)).send({ action: "approve" });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe("ALREADY_PROCESSED");
  });

  it("approve works on a pending entry", async () => {
    const other = await Attendance.findOne({ assignedOjtId: "AJ006", date: "2026-11-20" }).lean();
    const res = await request(app).patch(`/api/company/attendance/${other._id}`).set(bearer(rao)).send({ action: "approve" });
    expect(res.status).toBe(200);
    expect(res.body.data.approvalStatus).toBe("Approved");
    await Attendance.replaceOne({ _id: other._id }, other); // restore
  });

  it("missed entry: validation, ownership, status, duplicate, hours fit, then success", async () => {
    const day = addDays(todayIST(), -1);
    const body = { ojtId: "AJ006", date: day, status: "Present", hoursLogged: 8, taskNote: "Added by company: entry missed by student" };
    const add = (tok, b) => request(app).post("/api/company/attendance").set(bearer(tok)).send(b);

    expect((await add(rao, { ...body, date: addDays(todayIST(), 3) })).status).toBe(400); // future
    expect((await add(rao, { ...body, date: "2026-11-01" })).status).toBe(409); // before start
    expect((await add(rao, { ...body, taskNote: "" })).status).toBe(400);
    expect((await add(rao, { ...body, ojtId: "AJ999" })).status).toBe(404);
    expect((await add(priya, body)).status).toBe(403); // foreign placement
    expect((await add(rao, { ...body, ojtId: "AJ007" })).status).toBe(409); // Completed placement
    expect((await add(ravi, body)).status).toBe(403);

    const [{ h: used }] = await Attendance.aggregate([
      { $match: { assignedOjtId: "AJ006", approvalStatus: { $in: ["Approved", "Pending"] } } },
      { $group: { _id: null, h: { $sum: "$hoursLogged" } } },
    ]);
    await AssignedOJT.updateOne({ _id: "AJ006" }, { $set: { requiredHours: used + 2 } }); // only 2 hours left
    const tooMuch = await add(rao, body);
    expect(tooMuch.status).toBe(409);
    expect(tooMuch.body.code).toBe("HOURS_EXCEEDED");
    await AssignedOJT.updateOne({ _id: "AJ006" }, { $set: { requiredHours: 120 } });

    const ok = await add(rao, body);
    expect(ok.status).toBe(201);
    createdEntries.push(ok.body.data._id);
    expect(ok.body.data.addedByCompany).toBe(true);
    expect(ok.body.data.approvalStatus).toBe("Approved");
    expect(ok.body.data.approvedByCoordinatorId).toBe("CC01");

    const dup = await add(rao, body);
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe("ALREADY_MARKED");
    expect(await Notification.countDocuments({ userId: "U024", type: "AttendanceAdded", sentOn: { $gte: testStart } })).toBe(1);

    // the student cannot edit an entry added by the company
    const stu = await request(app).put(`/api/attendance/${ok.body.data._id}`).set(bearer(ravi)).send({ hoursLogged: 4 });
    expect(stu.status).toBe(403);
  });
});
