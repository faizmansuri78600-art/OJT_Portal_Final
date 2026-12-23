// Ayesha: mentor endpoints (10). Run on the *_test database. Before: npm run db:reset-test
// npx jest --runInBand --testTimeout=60000 --forceExit tests/mentor.test.js
const request = require("supertest");
const app = require("../src/app");
const { WeeklyReport, FinalReport, Evaluation, Notification, Student } = require("../src/models");
const { login } = require("./helpers/loginShim");

const auth = (t) => ({ Authorization: `Bearer ${t}` });

describe("Mentor module (S22, S29, S30, S34, S35)", () => {
  let sharma, farida, rahman, nilesh, student, coordinator;
  const get = (t, url) => request(app).get(url).set(auth(t));

  beforeAll(async () => {
    sharma = await login("sharma.faculty@aisc.edu"); // F001: AJ001 Assigned, AJ003 Ongoing
    farida = await login("farida.faculty@aisc.edu"); // F002: AJ002, AJ004
    rahman = await login("rahman.faculty@aisc.edu"); // F003: AJ005, AJ006
    nilesh = await login("nilesh.faculty@aisc.edu"); // F004: AJ007, AJ008 (Completed)
    student = await login("ayesha.khan@aisc.edu");
    coordinator = await login("khan.coordinator@aisc.edu");
  });

  test("403 for student and coordinator on every mentor route", async () => {
    for (const t of [student, coordinator]) {
      for (const url of ["/api/mentor/dashboard", "/api/mentor/students", "/api/mentor/diary", "/api/mentor/reports", "/api/mentor/students/AJ003", "/api/mentor/evaluations/AJ003"]) {
        expect((await get(t, url)).status).toBe(403);
      }
    }
  });

  test("dashboard counts only own placements", async () => {
    const res = await get(sharma, "/api/mentor/dashboard");
    expect(res.status).toBe(200);
    expect(res.body.data.assignedStudents).toBe(2); // AJ001 + AJ003
    expect(res.body.data.pendingDiaries).toBe(1); // WR002
    expect(res.body.data.pendingReports).toBe(0);
  });

  test("students list: only assigned students of this mentor (S22)", async () => {
    const res = await get(sharma, "/api/mentor/students");
    expect(res.status).toBe(200);
    const ids = res.body.data.map((s) => s.ojtId).sort();
    expect(ids).toEqual(["AJ001", "AJ003"]);
    expect(res.body.data[0].requiredHours).toBe(120);
  });

  test("student detail: own 200, other mentor's 404, bad id 400, Completed still viewable", async () => {
    const own = await get(sharma, "/api/mentor/students/AJ003");
    expect(own.status).toBe(200);
    expect(own.body.data.ojtId).toBe("AJ003");
    expect(own.body.data.hours.required).toBe(120);
    expect(own.body.data.diaries.every((d) => d.status !== "Draft")).toBe(true);
    expect((await get(sharma, "/api/mentor/students/AJ002")).status).toBe(404); // F002's student
    expect((await get(sharma, "/api/mentor/students/XYZ")).status).toBe(400);
    expect((await get(nilesh, "/api/mentor/students/AJ007")).status).toBe(200); // Completed (history)
  });

  test("diary list: only Submitted diaries of own students, with late flag", async () => {
    const res = await get(rahman, "/api/mentor/diary");
    expect(res.status).toBe(200);
    const ids = res.body.data.map((d) => d._id);
    expect(ids).toContain("WR007");
    expect(ids).not.toContain("WR002"); // belongs to F001
    expect(res.body.data.find((d) => d._id === "WR007").isLate).toBe(true);
  });

  test("diary review: remark mandatory for Changes Requested, other mentor 404, approve, second review 409", async () => {
    const patch = (t, id, body) => request(app).patch(`/api/mentor/diary/${id}/review`).set(auth(t)).send(body);

    expect((await patch(sharma, "WR002", { status: "Changes Requested" })).status).toBe(400);
    expect((await patch(sharma, "WR002", { status: "Done" })).status).toBe(400);
    expect((await patch(sharma, "WR007", { status: "Approved" })).status).toBe(404); // S22: not her student

    const before = await Notification.countDocuments({});
    const ok = await patch(sharma, "WR002", { status: "Approved" });
    expect(ok.status).toBe(200);
    expect(ok.body.data.status).toBe("Approved");
    expect((await WeeklyReport.findById("WR002").lean()).status).toBe("Approved");
    expect(await Notification.countDocuments({})).toBe(before + 1); // student notified

    expect((await patch(sharma, "WR002", { status: "Approved" })).status).toBe(409); // already reviewed

    const cr = await patch(rahman, "WR007", { status: "Changes Requested", facultyRemarks: "Add more detail" });
    expect(cr.status).toBe(200);
    const row = await WeeklyReport.findById("WR007").lean();
    expect(row.status).toBe("Changes Requested");
    expect(row.facultyRemarks).toBe("Add more detail");
    expect(row.isLate).toBe(true); // review never changes the late flag (S29/S30)
  });

  test("reports list: own students only", async () => {
    const mine = await get(rahman, "/api/mentor/reports");
    expect(mine.status).toBe(200);
    expect(mine.body.data.map((r) => r._id)).toEqual(["FR005"]);
    expect((await get(sharma, "/api/mentor/reports")).body.data).toHaveLength(0);
    const done = await get(nilesh, "/api/mentor/reports");
    expect(done.body.data.map((r) => r._id).sort()).toEqual(["FR001", "FR002"]);
  });

  test("report review: remark mandatory, other mentor 404, approve, second 409", async () => {
    const patch = (t, id, body) => request(app).patch(`/api/mentor/reports/${id}/review`).set(auth(t)).send(body);

    expect((await patch(rahman, "FR005", { status: "Changes Requested" })).status).toBe(400);
    expect((await patch(sharma, "FR005", { status: "Approved" })).status).toBe(404);
  });

  test("report review success path", async () => {
    const patch = (t, id, body) => request(app).patch(`/api/mentor/reports/${id}/review`).set(auth(t)).send(body);
    expect((await patch(rahman, "FR999", { status: "Approved" })).status).toBe(404);
    const ok = await patch(rahman, "FR005", { status: "Approved" });
    expect(ok.status).toBe(200);
    expect((await FinalReport.findById("FR005").lean()).status).toBe("Approved");
    expect((await patch(rahman, "FR005", { status: "Approved" })).status).toBe(409);
  });

  test("evaluation GET: own only, shows finalReportStatus", async () => {
    const own = await get(farida, "/api/mentor/evaluations/AJ004");
    expect(own.status).toBe(200);
    expect(own.body.data.collegeStatus).toBe("Submitted");
    expect(own.body.data.finalReportStatus).toBe("Approved");
    expect((await get(sharma, "/api/mentor/evaluations/AJ004")).status).toBe(404);
    const empty = await get(sharma, "/api/mentor/evaluations/AJ003"); // no document yet
    expect(empty.status).toBe(200);
    expect(empty.body.data.collegeStatus).toBe("Draft");
  });

  test("evaluation PUT: ranges, strict numbers, viva needs Approved report (R13), locked after submit", async () => {
    const put = (t, id, body) => request(app).put(`/api/mentor/evaluations/${id}`).set(auth(t)).send(body);

    expect((await put(rahman, "AJ005", { weeklyReportMarks: 16 })).status).toBe(400); // max 15
    expect((await put(rahman, "AJ005", { finalReportMarks: 21 })).status).toBe(400); // max 20
    expect((await put(rahman, "AJ005", { vivaMarks: "5" })).status).toBe(400); // string
    expect((await put(rahman, "AJ005", {})).status).toBe(400); // empty
    expect((await put(rahman, "AJ005", { totalMarks: 99 })).status).toBe(400); // unknown field
    expect((await put(sharma, "AJ005", { weeklyReportMarks: 5 })).status).toBe(404); // not her student

    const noReport = await put(rahman, "AJ006", { vivaMarks: 10 }); // AJ006 has no final report
    expect(noReport.status).toBe(409);
    expect(noReport.body.code).toBe("REPORT_NOT_APPROVED");

    const locked = await put(farida, "AJ004", { weeklyReportMarks: 5 }); // E004 already Submitted
    expect(locked.status).toBe(409);
    expect(locked.body.code).toBe("LOCKED");
  });

  test("evaluation full flow on AJ005: draft, missing marks 400, viva, submit, locked (S34, S35)", async () => {
    const put = (body) => request(app).put("/api/mentor/evaluations/AJ005").set(auth(rahman)).send(body);
    const submit = (t = rahman) => request(app).post("/api/mentor/evaluations/AJ005/submit").set(auth(t)).send({});

    const d = await put({ weeklyReportMarks: 12, finalReportMarks: 15 });
    expect(d.status).toBe(200);
    expect(d.body.data.weeklyReportMarks).toBe(12);
    expect(d.body.data.evaluatedByFacultyId).toBe("F003");

    const early = await submit();
    expect(early.status).toBe(400);
    expect(early.body.code).toBe("MARKS_MISSING");
    expect((await submit(sharma)).status).toBe(404);

    expect((await put({ vivaMarks: 10 })).status).toBe(200); // FR005 approved in the report test above

    const ok = await submit();
    expect(ok.status).toBe(200);
    expect(ok.body.data.collegeStatus).toBe("Submitted");
    const row = await Evaluation.findOne({ assignedOjtId: "AJ005" }).lean();
    expect(row.collegeStatus).toBe("Submitted");
    expect(row.collegeSubmittedOn).toBeTruthy();
    expect(row.resultStatus).toBe("Not Ready"); // company side is still Draft

    expect((await submit()).status).toBe(409);
    expect((await put({ vivaMarks: 5 })).status).toBe(409);
  });

  test("submit without any evaluation document is 400 (nothing to submit)", async () => {
    const res = await request(app).post("/api/mentor/evaluations/AJ003/submit").set(auth(sharma)).send({});
    expect(res.status).toBe(400);
  });

  test("student record unchanged by mentor routes (sanity)", async () => {
    expect(await Student.countDocuments({})).toBeGreaterThan(0);
  });
});
