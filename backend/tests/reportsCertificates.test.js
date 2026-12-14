// OWNER: Sameer. Final report (R11, S31) and certificates (S38).
const fs = require("fs");
const path = require("path");
const request = require("supertest");
const app = require("../src/app");
const { FinalReport, AssignedOJT, Certificate, Notification, Counter } = require("../src/models");
const { suite, connect, disconnect, tokenFor, bearer, snapshotCounters, restoreCounters } = require("./helpers/testAuth");

const countFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).length : 0);
const pdf = Buffer.from("%PDF-1.4 test report");

suite("final report", () => {
  let allCounters;
  let sana, imran, zoya, rao;
  let placement, fr005, counter;
  const created = [];
  const testStart = new Date();

  beforeAll(async () => {
    await connect();
    allCounters = await snapshotCounters();
    [sana, imran, zoya, rao] = await Promise.all(["sana.iqbal@aisc.edu", "imran.baig@aisc.edu", "zoya.ansari@aisc.edu", "rao@infotech.com"].map(tokenFor));
    placement = await AssignedOJT.findById("AJ003").lean();
    fr005 = await FinalReport.findById("FR005").lean();
    counter = await Counter.findById("finalreports").lean();
  });

  afterAll(async () => {
    await FinalReport.deleteMany({ _id: { $in: created } });
    await FinalReport.replaceOne({ _id: "FR005" }, fr005);
    await Counter.replaceOne({ _id: "finalreports" }, counter);
    await AssignedOJT.replaceOne({ _id: "AJ003" }, placement);
    await Notification.deleteMany({ type: "FinalReportSubmitted", sentOn: { $gte: testStart } });
    await restoreCounters(allCounters);
    await disconnect();
  });

  const upload = (tok, buf = pdf, name = "report.pdf") => request(app).post("/api/reports/final").set(bearer(tok)).attach("file", buf, name);

  it("access and file validation: 401, 403, missing file, wrong type, too large", async () => {
    expect((await request(app).post("/api/reports/final")).status).toBe(401);
    expect((await upload(rao)).status).toBe(403);
    const none = await request(app).post("/api/reports/final").set(bearer(imran));
    expect(none.status).toBe(400);
    expect(none.body.code).toBe("FILE_REQUIRED");
    const exe = await upload(imran, Buffer.from("MZ"), "x.exe");
    expect(exe.status).toBe(400);
    const big = await upload(imran, Buffer.alloc(11 * 1024 * 1024, 1), "big.pdf");
    expect(big.status).toBe(400);
    expect(big.body.code).toBe("FILE_TOO_LARGE");
  });

  it("S31: not enough approved hours -> 409 and the uploaded file is removed", async () => {
    const before = countFiles("uploads/reports");
    const res = await upload(sana); // 68 of 120 hours
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("HOURS_NOT_COMPLETE");
    expect(countFiles("uploads/reports")).toBe(before);
  });

  it("a report that is already Approved cannot be replaced (409) and its upload is removed", async () => {
    const before = countFiles("uploads/reports");
    const res = await upload(imran); // FR004 Approved
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("REPORT_EXISTS");
    expect(countFiles("uploads/reports")).toBe(before);
  });

  it("creates the first report when hours are complete (id from counters), notifies the mentor", async () => {
    await AssignedOJT.updateOne({ _id: "AJ003" }, { $set: { requiredHours: 68 } }); // 68 approved hours = complete
    const res = await upload(sana);
    expect(res.status).toBe(201);
    created.push(res.body.data._id);
    expect(res.body.data._id).toBe("FR006");
    expect(res.body.data.status).toBe("Submitted");
    fs.unlinkSync(res.body.data.fileUrl);
    expect(await Notification.countDocuments({ userId: "U005", type: "FinalReportSubmitted", sentOn: { $gte: testStart } })).toBe(1);
    const second = await upload(sana);
    expect(second.status).toBe(409);
  });

  it("after Changes Requested the student re-uploads: status goes back to Submitted", async () => {
    await FinalReport.updateOne({ _id: "FR005" }, { $set: { status: "Changes Requested", facultyRemarks: "Add conclusion" } });
    const res = await upload(zoya);
    expect(res.status).toBe(201);
    expect(res.body.data._id).toBe("FR005");
    expect(res.body.data.status).toBe("Submitted");
    expect(res.body.data.fileUrl).not.toBe(fr005.fileUrl);
    fs.unlinkSync(res.body.data.fileUrl);
  });

  it("GET /reports/mine: report, hours and canUpload with the reason", async () => {
    await AssignedOJT.updateOne({ _id: "AJ003" }, { $set: { requiredHours: 120 } });
    await FinalReport.deleteMany({ _id: { $in: created } }); // remove the report created above
    const a = await request(app).get("/api/reports/mine").set(bearer(sana));
    expect(a.status).toBe(200);
    expect(a.body.data.canUpload).toBe(false);
    expect(a.body.data.reason).toMatch(/after 120 approved hours/);
    expect(a.body.data.report).toBeNull();

    const b = await request(app).get("/api/reports/mine").set(bearer(imran));
    expect(b.body.data.report._id).toBe("FR004");
    expect(b.body.data.canUpload).toBe(false);
    expect(b.body.data.reason).toMatch(/Approved/);
    expect((await request(app).get("/api/reports/mine").set(bearer(rao))).status).toBe(403);
  });
});

suite("certificates", () => {
  let aman, ayesha, kabir, sharma, nilesh, rao, sunita, priya, khan, hod;
  const file = path.resolve(process.cwd(), "uploads/certificates/CERT-0001.pdf");
  let original;

  beforeAll(async () => {
    await connect();
    [aman, ayesha, kabir, sharma, nilesh, rao, sunita, priya, khan, hod] = await Promise.all(
      ["aman.shaikh@aisc.edu", "ayesha.khan@aisc.edu", "kabir.joshi@aisc.edu", "sharma.faculty@aisc.edu", "nilesh.faculty@aisc.edu",
        "rao@infotech.com", "sunita@infotech.com", "priya@nexawave.com", "khan.coordinator@aisc.edu", "ahmed.hod@aisc.edu"].map(tokenFor)
    );
    original = await Certificate.findById("CERT-0001").lean();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "%PDF-1.4 certificate");
  });

  afterAll(async () => {
    await Certificate.replaceOne({ _id: "CERT-0001" }, original);
    if (fs.existsSync(file)) fs.unlinkSync(file);
    await disconnect();
  });

  const dl = (tok, id = "CERT-0001") => request(app).get(`/api/certificates/${id}/download`).set(tok ? bearer(tok) : {});

  it("GET /certificates/mine: own certificates only, the stored file path is never sent", async () => {
    const res = await request(app).get("/api/certificates/mine").set(bearer(aman));
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    const item = res.body.data.items[0];
    expect(item._id).toBe("CERT-0001");
    expect(item.status).toBe("Issued");
    expect(item.canDownload).toBe(true);
    expect(item.companyName).toBe("InfoTech Solutions");
    expect(item).not.toHaveProperty("certificateUrl");
    expect((await request(app).get("/api/certificates/mine").set(bearer(ayesha))).body.data.items).toEqual([]);
    expect((await request(app).get("/api/certificates/mine")).status).toBe(401);
    expect((await request(app).get("/api/certificates/mine").set(bearer(rao))).status).toBe(403);
  });

  it("S38: download allowed for the student, the issuing company, the assigned mentor, coordinator and admin only", async () => {
    expect((await dl(null)).status).toBe(401);
    for (const [who, tok] of [["owner student", aman], ["company CC01", rao], ["company colleague CC09", sunita], ["assigned mentor", nilesh], ["coordinator", khan], ["admin", hod]]) {
      const res = await dl(tok);
      expect([who, res.status]).toEqual([who, 200]);
      expect(res.headers["content-type"]).toMatch(/pdf/);
      expect(res.headers["content-disposition"]).toMatch(/attachment; filename="CERT-0001.pdf"/);
    }
    for (const [who, tok] of [["other student", ayesha], ["student without placement", kabir], ["other mentor", sharma], ["other company", priya]]) {
      const res = await dl(tok);
      expect([who, res.status]).toEqual([who, 403]);
    }
    expect((await dl(aman, "abc")).status).toBe(400);
    expect((await dl(aman, "CERT-9999")).status).toBe(404);
  });

  it("revoked certificate: blocked for everyone except the admin", async () => {
    await Certificate.updateOne({ _id: "CERT-0001" }, { $set: { status: "Revoked", revokedReason: "Test" } });
    const res = await dl(aman);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("CERT_REVOKED");
    expect((await dl(hod)).status).toBe(200);
    const list = await request(app).get("/api/certificates/mine").set(bearer(aman));
    expect(list.body.data.items[0].canDownload).toBe(false);
    await Certificate.replaceOne({ _id: "CERT-0001" }, original);
  });

  it("missing file -> 404; a path outside uploads/ is never served", async () => {
    fs.unlinkSync(file);
    const missing = await dl(aman);
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe("FILE_MISSING");
    await Certificate.updateOne({ _id: "CERT-0001" }, { $set: { certificateUrl: "../package.json" } });
    expect((await dl(aman)).status).toBe(404);
    await Certificate.replaceOne({ _id: "CERT-0001" }, original);
  });
});
