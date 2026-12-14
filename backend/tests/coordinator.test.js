// Noziya: College Coordinator, 15 endpoints. Run on the *_test database. Before: npm run db:reset-test
// npx jest --runInBand --testTimeout=60000 --forceExit tests/coordinator.test.js
// Tests run in order and share data (assign, then reassign, then finalize ...).
const request = require("supertest");
const app = require("../src/app");
const { Student, Company, Application, AssignedOJT, Evaluation, Notification, Setting } = require("../src/models");
const { login } = require("./helpers/loginShim");

const auth = (t) => ({ Authorization: `Bearer ${t}` });
const day = (n) => new Date(Date.now() + 5.5 * 3600 * 1000 + n * 86400000).toISOString().slice(0, 10);

describe("College Coordinator (S21, S22, S32, S33, S36, S37, S44)", () => {
  let coord, student, company, mentor;
  let newOjt; // placement created by the assign test

  const get = (url) => request(app).get(url).set(auth(coord));
  const patch = (url, body) => request(app).patch(url).set(auth(coord)).send(body);
  const post = (url, body) => request(app).post(url).set(auth(coord)).send(body);
  const notifCount = (userId) => Notification.countDocuments({ userId });
  const withMentorLimit = async (limit, fn) => {
    await Setting.updateOne({ _id: "global" }, { $set: { mentorLimit: limit } });
    try {
      return await fn();
    } finally {
      await Setting.updateOne({ _id: "global" }, { $set: { mentorLimit: 10 } });
    }
  };

  beforeAll(async () => {
    coord = await login("khan.coordinator@aisc.edu"); // CG01
    student = await login("ayesha.khan@aisc.edu");
    company = await login("rao@infotech.com");
    mentor = await login("sharma.faculty@aisc.edu");
  });

  test("401 without token and 403 for student, company and mentor on all 15 routes", async () => {
    const routes = [
      ["get", "/api/coordinator/dashboard"], ["get", "/api/coordinator/students"],
      ["patch", "/api/coordinator/students/S1013/verify"], ["get", "/api/coordinator/companies"],
      ["patch", "/api/coordinator/companies/C006/decision"], ["get", "/api/coordinator/pending-assignments"],
      ["get", "/api/coordinator/mentors"], ["post", "/api/coordinator/mentor-assignments"],
      ["patch", "/api/coordinator/mentor-assignments/AJ001"], ["get", "/api/coordinator/ojt"],
      ["patch", "/api/coordinator/ojt/AJ001"], ["get", "/api/coordinator/termination-requests"],
      ["get", "/api/coordinator/results"], ["post", "/api/coordinator/results/AJ004/finalize"],
      ["get", "/api/coordinator/reports"],
    ];
    for (const [m, url] of routes) {
      expect((await request(app)[m](url)).status).toBe(401);
      for (const t of [student, company, mentor]) expect((await request(app)[m](url).set(auth(t))).status).toBe(403);
    }
  });

  test("1 dashboard: pending counts and stats from the seed data", async () => {
    const res = await get("/api/coordinator/dashboard");
    expect(res.status).toBe(200);
    expect(res.body.data.pending).toEqual({ students: 2, companies: 1, mentorAssignments: 0, resultsToFinalize: 1 });
    expect(res.body.data.stats).toMatchObject({ verifiedStudents: 12, approvedCompanies: 5, assignedOjts: 2, ongoingOjts: 4, completedOjts: 3, finalizedResults: 3 });
    expect((await get("/api/coordinator/dashboard?x=1")).status).toBe(400); // unknown query
  });

  test("2 students list: filter, pagination, bad query", async () => {
    const pending = await get("/api/coordinator/students?verificationStatus=Pending");
    expect(pending.status).toBe(200);
    expect(pending.body.data.items.map((s) => s.id)).toEqual(["S1013", "S1015"]);
    expect(pending.body.data.items[0].email).toBeTruthy();
    const all = await get("/api/coordinator/students?limit=5&page=2");
    expect(all.body.data.total).toBe(15);
    expect(all.body.data.items).toHaveLength(5);
    expect((await get("/api/coordinator/students?verificationStatus=Maybe")).status).toBe(400);
    expect((await get("/api/coordinator/students?limit=101")).status).toBe(400);
  });

  test("3 verify student: validation, 404, verify, reject, second decision 409 (S21)", async () => {
    const url = (id) => `/api/coordinator/students/${id}/verify`;
    expect((await patch(url("S1013"), { action: "Approve" })).status).toBe(400);
    expect((await patch(url("S1013"), { action: "Reject" })).status).toBe(400); // reason missing
    expect((await patch(url("S1013"), { action: "Verify", reason: "fine" })).status).toBe(400); // reason forbidden
    expect((await patch(url("X1"), { action: "Verify" })).status).toBe(400);
    expect((await patch(url("S9999"), { action: "Verify" })).status).toBe(404);

    const before = await notifCount("U031");
    const ok = await patch(url("S1013"), { action: "Verify" });
    expect(ok.status).toBe(200);
    expect(ok.body.data.verificationStatus).toBe("Verified");
    const row = await Student.findById("S1013").lean();
    expect(row.isVerified).toBe(true);
    expect(row.verifiedByCoordinatorId).toBe("CG01"); // from the token
    expect(await notifCount("U031")).toBe(before + 1);

    const again = await patch(url("S1013"), { action: "Verify" });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe("ALREADY_PROCESSED");

    const rej = await patch(url("S1015"), { action: "Reject", reason: "Roll number does not match" });
    expect(rej.status).toBe(200);
    const r = await Student.findById("S1015").lean();
    expect(r.verificationStatus).toBe("Rejected");
    expect(r.isVerified).toBe(false);
    expect(r.rejectReason).toBe("Roll number does not match");
    expect((await patch(url("S1014"), { action: "Verify" })).status).toBe(409); // already Rejected
  });

  test("4 companies list: filter and contacts", async () => {
    const pending = await get("/api/coordinator/companies?approvalStatus=Pending");
    expect(pending.status).toBe(200);
    expect(pending.body.data.items.map((c) => c.id)).toEqual(["C006"]);
    const all = await get("/api/coordinator/companies");
    expect(all.body.data.total).toBe(8);
    expect(all.body.data.items.find((c) => c.id === "C001").contacts).toHaveLength(2);
    expect((await get("/api/coordinator/companies?approvalStatus=Maybe")).status).toBe(400);
  });

  test("5 company decision: approve, idempotent 409, reject needs reason, suspend, reactivate (S44)", async () => {
    const url = (id) => `/api/coordinator/companies/${id}/decision`;
    expect((await patch(url("C006"), { decision: "Delete" })).status).toBe(400);
    expect((await patch(url("C006"), { decision: "Reject" })).status).toBe(400); // reason required
    expect((await patch(url("C006"), { decision: "Approve", reason: "x" })).status).toBe(400); // reason forbidden
    expect((await patch(url("C999"), { decision: "Approve" })).status).toBe(404);

    const before = await notifCount("U015");
    const ok = await patch(url("C006"), { decision: "Approve" });
    expect(ok.status).toBe(200);
    expect(ok.body.data.approvalStatus).toBe("Approved");
    const row = await Company.findById("C006").lean();
    expect(row.isVerified).toBe(true);
    expect(row.verifiedByCoordinatorId).toBe("CG01");
    expect(row.approvedOn).toBeTruthy();
    expect(await notifCount("U015")).toBe(before + 1);

    const again = await patch(url("C006"), { decision: "Approve" });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe("ALREADY_PROCESSED");

    expect((await patch(url("C007"), { decision: "Approve" })).status).toBe(409); // Rejected cannot be approved
    expect((await patch(url("C001"), { decision: "Reject", reason: "Too late now" })).status).toBe(409); // Approved cannot be rejected

    expect((await patch(url("C005"), { decision: "Suspend", reason: "Policy breach" })).status).toBe(200);
    expect((await Company.findById("C005").lean()).approvalStatus).toBe("Suspended");
    expect((await patch(url("C005"), { decision: "Suspend" })).body.code).toBe("ALREADY_PROCESSED");
    expect((await patch(url("C008"), { decision: "Approve" })).status).toBe(200); // Suspended -> Approved
  });

  test("6 mentors list: active load and limit", async () => {
    const res = await get("/api/coordinator/mentors");
    expect(res.status).toBe(200);
    expect(res.body.data.mentorLimit).toBe(10);
    const by = Object.fromEntries(res.body.data.items.map((m) => [m.id, m]));
    expect(Object.keys(by).sort()).toEqual(["F001", "F002", "F003", "F004", "F005"]);
    expect(by.F001.activeLoad).toBe(2); // AJ001 + AJ003
    expect(by.F004.activeLoad).toBe(0); // only Completed placements
    expect(by.F004.canAssign).toBe(true);
    expect(by.F004.availableSlots).toBe(10);
  });

  test("7 pending assignments: empty at first, then the Offer Accepted applications without a placement", async () => {
    expect((await get("/api/coordinator/pending-assignments")).body.data.items).toEqual([]);
    // fixtures: two Offer Accepted applications that have no placement yet
    await Application.updateOne({ _id: "AP011" }, { $set: { status: "Offer Accepted" } }); // S1011 -> O0010 (C003)
    await Application.create({ _id: "AP101", studentId: "S1012", opportunityId: "O0001", status: "Offer Accepted", appliedOn: "2026-12-01", reviewedOn: "2026-12-05" });

    const res = await get("/api/coordinator/pending-assignments");
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((a) => a.applicationId).sort()).toEqual(["AP011", "AP101"]);
    expect(res.body.data.items[0].student.name).toBeTruthy();
    expect((await get("/api/coordinator/pending-assignments?limit=0")).status).toBe(400);
    expect((await get("/api/coordinator/dashboard")).body.data.pending.mentorAssignments).toBe(2);
  });

  test("8 assign mentor: validation, rules, mentor limit (R9), success + notifications (S32)", async () => {
    const assign = (body) => post("/api/coordinator/mentor-assignments", body);
    expect((await assign({ applicationId: "AP011" })).status).toBe(400);
    expect((await assign({ applicationId: "X1", facultyId: "F005" })).status).toBe(400);
    expect((await assign({ applicationId: "AP011", facultyId: "F005", studentId: "S1001" })).status).toBe(400); // unknown field
    expect((await assign({ applicationId: "AP999", facultyId: "F005" })).status).toBe(404);
    expect((await assign({ applicationId: "AP012", facultyId: "F005" })).status).toBe(409); // Under Review
    const dup = await assign({ applicationId: "AP001", facultyId: "F005" }); // already has AJ001
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe("ALREADY_ASSIGNED");
    expect((await assign({ applicationId: "AP011", facultyId: "F999" })).status).toBe(404);

    const full = await withMentorLimit(1, () => assign({ applicationId: "AP101", facultyId: "F001" })); // F001 has 2
    expect(full.status).toBe(409);
    expect(full.body.code).toBe("MENTOR_LIMIT_REACHED");
    expect(await AssignedOJT.countDocuments({ applicationId: "AP101" })).toBe(0); // transaction rolled back

    const before = { student: await notifCount("U029"), mentor: await notifCount("U009"), company: await notifCount("U012") };
    const ok = await assign({ applicationId: "AP011", facultyId: "F005" });
    expect(ok.status).toBe(201);
    newOjt = ok.body.data.id;
    expect(newOjt).toMatch(/^AJ\d+$/);
    expect(ok.body.data).toMatchObject({ studentId: "S1011", companyId: "C003", facultyId: "F005", assignedByCoordinatorId: "CG01", requiredHours: 120, status: "Assigned" });
    expect(await AssignedOJT.findById(newOjt).lean()).toBeTruthy();
    expect(await notifCount("U029")).toBe(before.student + 1);
    expect(await notifCount("U009")).toBe(before.mentor + 1);
    expect(await notifCount("U012")).toBe(before.company + 1); // CC03 of C003

    expect((await assign({ applicationId: "AP011", facultyId: "F005" })).status).toBe(409); // second time
    expect((await assign({ applicationId: "AP101", facultyId: "F004" })).status).toBe(201);
    expect((await get("/api/coordinator/pending-assignments")).body.data.items).toEqual([]);
  });

  test("9 reassign mentor: reason required, history kept, limit checked (S33)", async () => {
    const re = (id, body) => patch(`/api/coordinator/mentor-assignments/${id}`, body);
    expect((await re(newOjt, { facultyId: "F003" })).status).toBe(400); // no reason
    expect((await re("X1", { facultyId: "F003", reason: "Workload" })).status).toBe(400);
    expect((await re("AJ999", { facultyId: "F003", reason: "Workload" })).status).toBe(404);
    expect((await re("AJ007", { facultyId: "F003", reason: "Workload" })).status).toBe(409); // Completed
    expect((await re(newOjt, { facultyId: "F999", reason: "Workload" })).status).toBe(404);
    expect((await re(newOjt, { facultyId: "F005", reason: "Workload" })).body.code).toBe("SAME_MENTOR");

    const full = await withMentorLimit(1, () => re(newOjt, { facultyId: "F001", reason: "Workload" }));
    expect(full.status).toBe(409);
    expect(full.body.code).toBe("MENTOR_LIMIT_REACHED");
    expect((await AssignedOJT.findById(newOjt).lean()).facultyId).toBe("F005"); // unchanged

    const oldMentorNotif = await notifCount("U009");
    const ok = await re(newOjt, { facultyId: "F003", reason: "Mentor on leave" });
    expect(ok.status).toBe(200);
    expect(ok.body.data.facultyId).toBe("F003");
    expect(ok.body.data.mentorHistory).toHaveLength(1);
    expect(ok.body.data.mentorHistory[0]).toMatchObject({ facultyId: "F005", reason: "Mentor on leave" });
    expect(await notifCount("U009")).toBe(oldMentorNotif + 1); // old mentor told
  });

  test("10 tracking list: filters and pagination", async () => {
    const all = await get("/api/coordinator/ojt?limit=100");
    expect(all.status).toBe(200);
    expect(all.body.data.total).toBe(12); // AJ001-AJ010 + 2 new
    expect(all.body.data.items[0].student).toBeTruthy();
    const done = await get("/api/coordinator/ojt?status=Completed");
    expect(done.body.data.items.map((i) => i.id)).toEqual(["AJ007", "AJ008", "AJ009"]);
    const c001 = (await get("/api/coordinator/ojt?companyId=C001")).body.data.items.map((i) => i.id);
    expect(c001).toEqual(expect.arrayContaining(["AJ001", "AJ006", "AJ007"])); // + the AP101 placement (O0001 is C001)
    expect(c001).toHaveLength(4);
    expect((await get("/api/coordinator/ojt?facultyId=F002")).body.data.items.map((i) => i.id)).toEqual(["AJ002", "AJ004"]);
    expect((await get("/api/coordinator/ojt?department=BCA&limit=2&page=2")).body.data.items).toHaveLength(2);
    expect((await get("/api/coordinator/ojt?department=NoSuchDept")).body.data.total).toBe(0);
    expect((await get("/api/coordinator/ojt?status=Maybe")).status).toBe(400);
    expect((await get("/api/coordinator/ojt?companyId=X")).status).toBe(400);
  });

  test("11 update placement: extend, cancel, terminate (S36)", async () => {
    const upd = (id, body) => patch(`/api/coordinator/ojt/${id}`, body);
    // validation
    expect((await upd("AJ003", { action: "extend" })).status).toBe(400); // endDate missing
    expect((await upd("AJ003", { action: "terminate", endDate: "2027-05-01" })).status).toBe(400);
    expect((await upd("AJ003", { action: "terminate" })).status).toBe(400); // reason missing
    expect((await upd("AJ003", { action: "pause" })).status).toBe(400);
    expect((await upd("AJ999", { action: "cancel" })).status).toBe(404);

    // extend (AJ003 ends 2027-01-29)
    expect((await upd("AJ003", { action: "extend", endDate: "2027-01-29" })).status).toBe(400); // same date
    expect((await upd("AJ003", { action: "extend", endDate: "2027-01-01" })).status).toBe(400); // earlier
    expect((await upd("AJ003", { action: "extend", endDate: "2027-02-31" })).status).toBe(400); // not a real date
    expect((await upd("AJ001", { action: "extend", endDate: "2027-05-01" })).status).toBe(409); // Assigned, not Ongoing
    const ext = await upd("AJ003", { action: "extend", endDate: "2027-03-01" });
    expect(ext.status).toBe(200);
    expect((await AssignedOJT.findById("AJ003").lean()).endDate).toBe("2027-03-01");

    // cancel only before start
    expect((await upd("AJ003", { action: "cancel" })).status).toBe(409); // Ongoing
    const can = await upd("AJ002", { action: "cancel", reason: "Student withdrew" });
    expect(can.status).toBe(200);
    expect((await AssignedOJT.findById("AJ002").lean()).status).toBe("Cancelled");
    expect((await upd("AJ002", { action: "cancel" })).status).toBe(409);

    // terminate: only Ongoing; closes the company's pending request
    await AssignedOJT.updateOne({ _id: "AJ005" }, { $set: { terminationRequest: { reason: "Student left without notice", requestedOn: new Date(), status: "Pending" } } });
    expect((await upd("AJ001", { action: "terminate", reason: "No show" })).status).toBe(409); // Assigned
    const term = await upd("AJ005", { action: "terminate", reason: "No show for two weeks" });
    expect(term.status).toBe(200);
    const row = await AssignedOJT.findById("AJ005").lean();
    expect(row.status).toBe("Terminated");
    expect(row.terminateReason).toBe("No show for two weeks");
    expect(row.terminationRequest.status).toBe("Approved");
    expect(row.terminationRequest.decidedByCoordinatorId).toBe("CG01");
    expect((await upd("AJ005", { action: "terminate", reason: "Again" })).status).toBe(409);
  });

  test("12 termination requests: list and filter", async () => {
    const all = await get("/api/coordinator/termination-requests");
    expect(all.status).toBe(200);
    expect(all.body.data.items.map((i) => i.ojtId)).toEqual(["AJ005"]);
    expect(all.body.data.items[0]).toMatchObject({ requestStatus: "Approved", reason: "Student left without notice", placementStatus: "Terminated" });
    expect((await get("/api/coordinator/termination-requests?status=Pending")).body.data.items).toEqual([]);
    expect((await get("/api/coordinator/termination-requests?status=Approved")).body.data.total).toBe(1);
    expect((await get("/api/coordinator/termination-requests?status=Maybe")).status).toBe(400);
  });

  test("13 results list: Ready first, marks and pass flag", async () => {
    const res = await get("/api/coordinator/results");
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(4); // E004 Ready + E001-E003 Finalized
    expect(res.body.data.items[0]).toMatchObject({ ojtId: "AJ004", resultStatus: "Ready" });
    expect(res.body.data.items[0].totalMarks).toBe(80); // 20+15+8+11+15+11
    expect(res.body.data.items[0].passed).toBe(true);
    const fin = await get("/api/coordinator/results?resultStatus=Finalized");
    expect(fin.body.data.items.map((i) => i.ojtId).sort()).toEqual(["AJ007", "AJ008", "AJ009"]);
    expect(fin.body.data.items.find((i) => i.ojtId === "AJ009").passed).toBe(false); // 38 < 40
    expect((await get("/api/coordinator/results?resultStatus=Draft")).status).toBe(400);
  });

  test("15 reports: json, csv, pdf, filters and bad input", async () => {
    const json = await get("/api/coordinator/reports?limit=100");
    expect(json.status).toBe(200);
    expect(json.body.data.total).toBe(12);
    expect(json.body.data.summary).toBeTruthy();
    const done = await get("/api/coordinator/reports?status=Completed");
    expect(done.body.data.items.every((r) => r.status === "Completed")).toBe(true);
    expect((await get("/api/coordinator/reports?from=2026-08-01&to=2026-08-31")).body.data.items.map((r) => r.ojtId).sort()).toEqual(["AJ007", "AJ008", "AJ009"]);

    const csv = await get("/api/coordinator/reports?format=csv");
    expect(csv.status).toBe(200);
    expect(csv.headers["content-type"]).toMatch(/text\/csv/);
    expect(csv.text).toContain("AJ007");
    const pdf = await get("/api/coordinator/reports?format=pdf");
    expect(pdf.status).toBe(200);
    expect(pdf.headers["content-type"]).toMatch(/application\/pdf/);

    expect((await get("/api/coordinator/reports?format=xml")).status).toBe(400);
    expect((await get("/api/coordinator/reports?from=2026-12-31&to=2026-01-01")).status).toBe(400);
    expect((await get("/api/coordinator/reports?from=2026-02-31")).status).toBe(400);
  });

  test("14 finalize: rules, server-side total, Completed + notifications, second call 409 (S37)", async () => {
    const fin = (id) => post(`/api/coordinator/results/${id}/finalize`, undefined);
    expect((await fin("X1")).status).toBe(400);
    expect((await fin("AJ999")).status).toBe(404);
    expect((await fin("AJ003")).body.code).toBe("EVALUATION_NOT_FOUND"); // no evaluation yet
    const notReady = await fin("AJ005"); // E005 is Not Ready
    expect(notReady.status).toBe(409);
    expect(notReady.body.code).toBe("NOT_READY");
    expect((await fin("AJ007")).body.code).toBe("ALREADY_FINALIZED");
    expect((await post("/api/coordinator/results/AJ004/finalize", { totalMarks: 100 })).status).toBe(400); // client cannot send marks

    const before = { student: await notifCount("U022"), mentor: await notifCount("U006"), company: await notifCount("U013") };
    const ok = await fin("AJ004");
    expect(ok.status).toBe(200);
    expect(ok.body.data).toMatchObject({ ojtId: "AJ004", resultStatus: "Finalized", totalMarks: 80, passMark: 40, passed: true, placementStatus: "Completed" });

    const ev = await Evaluation.findOne({ assignedOjtId: "AJ004" }).lean();
    expect(ev.resultStatus).toBe("Finalized");
    expect(ev.totalMarks).toBe(80);
    expect(ev.finalizedByCoordinatorId).toBe("CG01");
    expect(ev.evaluatedOn).toBe(day(0));
    expect((await AssignedOJT.findById("AJ004").lean()).status).toBe("Completed");
    expect(await notifCount("U022")).toBe(before.student + 1); // S1004
    expect(await notifCount("U006")).toBe(before.mentor + 1); // F002
    expect(await notifCount("U013")).toBe(before.company + 1); // CC04 of C004

    const again = await fin("AJ004");
    expect(again.status).toBe(409);
    expect(again.body.code).toBe("ALREADY_FINALIZED");
    expect((await get("/api/coordinator/results?resultStatus=Ready")).body.data.items).toEqual([]);
  });
});
