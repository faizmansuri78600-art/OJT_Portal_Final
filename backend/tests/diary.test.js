// OWNER: Sameer. Weekly diary. Scenarios S29, S30, rules R19, R12.
const request = require("supertest");
const app = require("../src/app");
const { WeeklyReport, AssignedOJT, Notification, Counter } = require("../src/models");
const { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters } = require("./helpers/testAuth");
const { todayIST } = require("../src/utils/dates");

suite("weekly diary", () => {
  let allCounters;
  let sana, imran, rao;
  let placement, wr003, wr006, counter;
  const created = [];
  const testStart = new Date();

  beforeAll(async () => {
    await connect();
    allCounters = await snapshotCounters();
    [sana, imran, rao] = await Promise.all(["sana.iqbal@aisc.edu", "imran.baig@aisc.edu", "rao@infotech.com"].map(tokenFor));
    placement = await AssignedOJT.findById("AJ003").lean();
    // Monday start far in the past so that weeks 1 to 8 have already started whatever today's date is
    await AssignedOJT.updateOne({ _id: "AJ003" }, { $set: { startDate: "2026-10-05" } });
    wr003 = await WeeklyReport.findById("WR003").lean();
    wr006 = await WeeklyReport.findById("WR006").lean();
    counter = await Counter.findById("weeklyreports").lean();
  });

  afterAll(async () => {
    await WeeklyReport.deleteMany({ _id: { $in: created } });
    await WeeklyReport.replaceOne({ _id: "WR003" }, wr003);
    await WeeklyReport.replaceOne({ _id: "WR006" }, wr006);
    await Counter.replaceOne({ _id: "weeklyreports" }, counter);
    await AssignedOJT.replaceOne({ _id: "AJ003" }, placement);
    await Notification.deleteMany({ type: "DiarySubmitted", sentOn: { $gte: testStart } });
    await restoreCounters(allCounters);
    await disconnect();
  });

  it("GET /diary/mine: items with week range, deadline, flags and the missing weeks", async () => {
    const res = await request(app).get("/api/diary/mine").set(bearer(sana));
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.items.map((i) => i._id)).toEqual(["WR001", "WR002", "WR003"]);
    expect(d.items[0].weekFrom).toBe("2026-10-05");
    expect(d.items[0].weekTo).toBe("2026-10-11");
    expect(d.items[2].canEdit).toBe(true);
    expect(d.items[0].canEdit).toBe(false);
    expect(d.currentWeekNumber).toBeGreaterThan(3);
    expect(d.missingWeeks).not.toContain(1);
    expect(d.missingWeeks).toContain(4);
  });

  it("access: 401 without token, 403 for company", async () => {
    expect((await request(app).get("/api/diary/mine")).status).toBe(401);
    expect((await request(app).get("/api/diary/mine").set(bearer(rao))).status).toBe(403);
    expect((await request(app).post("/api/diary").set(bearer(rao)).send({ weekNumber: 4, taskAssigned: "x" })).status).toBe(403);
  });

  it("create draft: validation, duplicate week, future week, success with next id", async () => {
    const post = (b) => request(app).post("/api/diary").set(bearer(sana)).send(b);
    expect((await post({ weekNumber: 4 })).status).toBe(400); // taskAssigned required
    expect((await post({ weekNumber: 0, taskAssigned: "x" })).status).toBe(400);
    expect((await post({ weekNumber: 4, taskAssigned: "x", status: "Approved" })).status).toBe(400); // unknown field
    const dup = await post({ weekNumber: 3, taskAssigned: "x" });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe("DIARY_EXISTS");
    const future = await post({ weekNumber: 60, taskAssigned: "x" });
    expect(future.status).toBe(400);
    expect(future.body.code).toBe("FUTURE_WEEK");

    const ok = await post({ weekNumber: 4, taskAssigned: "Testing module", workCompleted: "short" });
    expect(ok.status).toBe(201);
    created.push(ok.body.data._id);
    expect(ok.body.data._id).toBe("WR016");
    expect(ok.body.data.status).toBe("Draft");

    // S29/validation at submit time: work completed too short
    const sub = await request(app).post("/api/diary/WR016/submit").set(bearer(sana));
    expect(sub.status).toBe(400);
  });

  it("update: only Draft or Changes Requested, only the owner, valid id", async () => {
    const put = (tok, id, b) => request(app).put(`/api/diary/${id}`).set(bearer(tok)).send(b);
    expect((await put(sana, "WR001", { learnings: "x" })).status).toBe(409); // Approved
    expect((await put(sana, "WR002", { learnings: "x" })).status).toBe(409); // Submitted
    expect((await put(imran, "WR003", { learnings: "x" })).status).toBe(403); // not the owner
    expect((await put(sana, "xyz", { learnings: "x" })).status).toBe(400);
    expect((await put(sana, "WR999", { learnings: "x" })).status).toBe(404);
    expect((await put(sana, "WR003", {})).status).toBe(400);
    const ok = await put(sana, "WR003", { learnings: "Prototype tools" });
    expect(ok.status).toBe(200);
    expect(ok.body.data.learnings).toBe("Prototype tools");
  });

  it("submit: Draft -> Submitted, late flag decided at the first submission (S29), mentor notified", async () => {
    const sub = await request(app).post("/api/diary/WR003/submit").set(bearer(sana));
    expect(sub.status).toBe(200);
    expect(sub.body.data.status).toBe("Submitted");
    expect(sub.body.data.submittedOn).toBe(todayIST());
    expect(sub.body.data.isLate).toBe(true); // week 3 ended long ago
    expect(await Notification.countDocuments({ userId: "U005", type: "DiarySubmitted", sentOn: { $gte: testStart } })).toBe(1); // mentor Dr. Sharma

    const again = await request(app).post("/api/diary/WR003/submit").set(bearer(sana));
    expect(again.status).toBe(409);
    expect((await request(app).post("/api/diary/WR003/submit").set(bearer(imran))).status).toBe(403);
  });

  it("S30: after Changes Requested the student can edit and re-submit; isLate and submittedOn are kept", async () => {
    // WR006 (Imran, AJ004): Changes Requested, first submitted on 2026-10-23, not late
    const edit = await request(app).put("/api/diary/WR006").set(bearer(imran)).send({ workCompleted: "Added Joi request validation for all routes" });
    expect(edit.status).toBe(200);
    const sub = await request(app).post("/api/diary/WR006/submit").set(bearer(imran));
    expect(sub.status).toBe(200);
    expect(sub.body.data.status).toBe("Submitted");
    expect(sub.body.data.submittedOn).toBe("2026-10-23");
    expect(sub.body.data.isLate).toBe(false);
  });

  it("attachment: wrong type rejected (400), a valid file is stored and then replaced without leaving the old file", async () => {
    const bad = await request(app).post("/api/diary").set(bearer(sana)).field("weekNumber", "5").field("taskAssigned", "x").attach("file", Buffer.from("MZ"), "virus.exe");
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("FILE_TYPE");

    const ok = await request(app).post("/api/diary").set(bearer(sana)).field("weekNumber", "5").field("taskAssigned", "With file").attach("file", Buffer.from("%PDF-1.4 a"), "notes.pdf");
    expect(ok.status).toBe(201);
    created.push(ok.body.data._id);
    expect(ok.body.data.attachmentUrl).toMatch(/^uploads[\\/]diary[\\/]/);
    const fs = require("fs");
    expect(fs.existsSync(ok.body.data.attachmentUrl)).toBe(true);

    const rep = await request(app).put(`/api/diary/${ok.body.data._id}`).set(bearer(sana)).attach("file", Buffer.from("%PDF-1.4 b"), "notes2.pdf");
    expect(rep.status).toBe(200);
    await new Promise((r) => setTimeout(r, 100));
    expect(fs.existsSync(ok.body.data.attachmentUrl)).toBe(false); // old file removed
    expect(fs.existsSync(rep.body.data.attachmentUrl)).toBe(true);
    fs.unlinkSync(rep.body.data.attachmentUrl);

    // validation failure after upload must not leave a file behind
    const before = fs.readdirSync("uploads/diary").length;
    const inv = await request(app).post("/api/diary").set(bearer(sana)).field("weekNumber", "0").field("taskAssigned", "x").attach("file", Buffer.from("%PDF-1.4"), "n.pdf");
    expect(inv.status).toBe(400);
    expect(fs.readdirSync("uploads/diary").length).toBe(before);
  });
});
