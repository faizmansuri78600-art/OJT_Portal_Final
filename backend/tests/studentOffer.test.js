// Run on the *_test database only. Fixtures are created here (AP9xx) and removed in afterAll,
// but run `npm run db:reset-test` before every run anyway.
//
// The accept / decline code uses a MongoDB TRANSACTION: it needs Atlas (or any replica set).
// The two tests marked [transaction] prove the rollback. Set SKIP_TX_TESTS=1 only on a database without transactions.
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { loadEnv } = require("../src/config/env");
const generateToken = require("../src/utils/generateToken");
const { ROLES } = require("../src/constants/roles");
const { Application, OJTOpportunity, Notification } = require("../src/models");
const { todayIST, addDays } = require("../src/utils/dates");

const tokenFor = (userId, role) => generateToken({ _id: userId, role }, loadEnv().jwtSecret, "1h");
const txTest = process.env.SKIP_TX_TESTS ? test.skip : test;

const FIXTURE_OPPS = ["O0002", "O0003", "O0004", "O0005", "O0010", "O0012", "O0013", "O0018", "O0019", "O0020"];

describe("Withdraw and respond to offer (Step 3)", () => {
  const today = todayIST();
  const future = addDays(today, 7);
  const yesterday = addDays(today, -1);
  const startedAt = new Date();
  let originalSeats;
  let nida, fatima, aman, arjun, ayesha, rao;

  const row = (id, studentId, opportunityId, status, extra = {}) => ({
    _id: id, studentId, opportunityId, status, appliedOn: addDays(today, -10), reviewedOn: null,
    coverNote: null, offerExpiresOn: null, rejectReason: null, ...extra,
  });

  const fixtures = [
    // Nida S1008 (Completed OJT before, free to accept): the S15 scenario
    row("AP910", "S1008", "O0004", "Selected", { offerExpiresOn: future }),
    row("AP911", "S1008", "O0005", "Selected", { offerExpiresOn: future }),
    row("AP912", "S1008", "O0010", "Applied"),
    row("AP913", "S1008", "O0012", "Under Review"),
    row("AP914", "S1008", "O0003", "Rejected", { rejectReason: "Not a fit" }),
    // Fatima S1010: decline, expiry, withdraw rules
    row("AP920", "S1010", "O0020", "Selected", { offerExpiresOn: future }),
    row("AP921", "S1010", "O0003", "Selected", { offerExpiresOn: yesterday }),
    row("AP922", "S1010", "O0013", "Applied"),
    row("AP923", "S1010", "O0010", "Under Review"),
    row("AP924", "S1010", "O0012", "Selected", { offerExpiresOn: future }),
    row("AP925", "S1010", "O0005", "Rejected", { rejectReason: "Not a fit" }),
    row("AP926", "S1010", "O0019", "Applied"),
    // Aman S1007: rollback when the seat is gone
    row("AP930", "S1007", "O0019", "Selected", { offerExpiresOn: future }),
    row("AP931", "S1007", "O0002", "Applied"),
    // Arjun S1009: two offers answered at the same time
    row("AP940", "S1009", "O0018", "Selected", { offerExpiresOn: future }),
    row("AP941", "S1009", "O0005", "Selected", { offerExpiresOn: future }),
  ];

  beforeAll(async () => {
    await mongoose.connect(loadEnv().mongoUri, { serverSelectionTimeoutMS: 10000 });
    if (!mongoose.connection.name.endsWith("_test")) {
      throw new Error(`Refusing to run: database "${mongoose.connection.name}" does not end with _test`);
    }
    nida = tokenFor("U026", ROLES.STUDENT);
    fatima = tokenFor("U028", ROLES.STUDENT);
    aman = tokenFor("U025", ROLES.STUDENT);
    arjun = tokenFor("U027", ROLES.STUDENT);
    ayesha = tokenFor("U019", ROLES.STUDENT);
    rao = tokenFor("U010", ROLES.COMPANY);

    const opps = await OJTOpportunity.find({ _id: { $in: FIXTURE_OPPS } }).lean();
    originalSeats = new Map(opps.map((o) => [o._id, o.seatsFilled]));
    await Application.deleteMany({ _id: { $in: fixtures.map((f) => f._id) } });
    await Application.insertMany(fixtures);
  });

  afterAll(async () => {
    await Application.deleteMany({ _id: { $in: fixtures.map((f) => f._id) } });
    for (const [id, seatsFilled] of originalSeats) await OJTOpportunity.updateOne({ _id: id }, { $set: { seatsFilled } });
    await Notification.deleteMany({ sentOn: { $gte: startedAt } });
    await mongoose.connection.close();
  });

  const withdraw = (token, id) => request(app).patch(`/api/applications/${id}/withdraw`).set("Authorization", `Bearer ${token}`);
  const respond = (token, id, body) => request(app).patch(`/api/applications/${id}/respond`).set("Authorization", `Bearer ${token}`).send(body);
  const statusOf = async (id) => (await Application.findById(id).lean()).status;
  const seatsOf = async (id) => (await OJTOpportunity.findById(id).lean()).seatsFilled;
  const noteTypes = async (userId) => (await Notification.find({ userId, sentOn: { $gte: startedAt } }).lean()).map((n) => n.type);

  describe("PATCH /api/applications/:id/withdraw", () => {
    test("401 without token, 403 for a Company token", async () => {
      expect((await request(app).patch("/api/applications/AP922/withdraw")).status).toBe(401);
      expect((await withdraw(rao, "AP922")).status).toBe(403);
    });

    test("400 for a bad id, 404 for an unknown id", async () => {
      expect((await withdraw(fatima, "bad%20id")).status).toBe(400);
      expect((await withdraw(fatima, "AP9999")).status).toBe(404);
    });

    test("TC-X03: another student's application gives 404 and stays unchanged", async () => {
      const res = await withdraw(fatima, "AP912"); // belongs to Nida
      expect(res.status).toBe(404);
      expect(await statusOf("AP912")).toBe("Applied");
    });

    test("Applied and Under Review can be withdrawn", async () => {
      const a = await withdraw(fatima, "AP922");
      expect(a.status).toBe(200);
      expect(a.body.data).toEqual({ id: "AP922", status: "Withdrawn" });
      expect((await withdraw(fatima, "AP923")).status).toBe(200);
      expect(await statusOf("AP923")).toBe("Withdrawn");
    });

    test("withdrawing twice is blocked", async () => {
      const res = await withdraw(fatima, "AP922");
      expect([res.status, res.body.code]).toEqual([409, "INVALID_STATUS"]);
    });

    test("S14: after Selected the student must Decline, not Withdraw", async () => {
      const res = await withdraw(fatima, "AP924");
      expect([res.status, res.body.code]).toEqual([409, "USE_DECLINE"]);
      expect(await statusOf("AP924")).toBe("Selected");
    });

    test("a Rejected application cannot be withdrawn", async () => {
      const res = await withdraw(fatima, "AP925");
      expect([res.status, res.body.code]).toEqual([409, "INVALID_STATUS"]);
    });
  });

  describe("PATCH /api/applications/:id/respond", () => {
    test("401 without token, 403 for a Company token", async () => {
      expect((await request(app).patch("/api/applications/AP920/respond").send({ action: "decline" })).status).toBe(401);
      expect((await respond(rao, "AP920", { action: "decline" })).status).toBe(403);
    });

    test("400 for a bad action or extra fields", async () => {
      expect((await respond(fatima, "AP920", {})).status).toBe(400);
      expect((await respond(fatima, "AP920", { action: "maybe" })).status).toBe(400);
      expect((await respond(fatima, "AP920", { action: "decline", studentId: "S1001" })).status).toBe(400);
      expect((await respond(fatima, "AP920", { action: { $ne: "" } })).status).toBe(400);
    });

    test("TC-X03: another student's offer gives 404 and stays Selected", async () => {
      const res = await respond(ayesha, "AP920", { action: "decline" });
      expect(res.status).toBe(404);
      expect(await statusOf("AP920")).toBe("Selected");
    });

    test("an expired offer cannot be accepted or declined (S16)", async () => {
      for (const action of ["accept", "decline"]) {
        const res = await respond(fatima, "AP921", { action });
        expect([res.status, res.body.code]).toEqual([409, "OFFER_EXPIRED"]);
      }
      expect(await statusOf("AP921")).toBe("Selected");
    });

    test("only a Selected application can be answered", async () => {
      const res = await respond(fatima, "AP926", { action: "accept" }); // Applied
      expect([res.status, res.body.code]).toEqual([409, "INVALID_STATUS"]);
    });

    test("decline: Offer Declined, seat not touched, company coordinator notified", async () => {
      const before = await seatsOf("O0020");
      const res = await respond(fatima, "AP920", { action: "decline" });
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({ id: "AP920", status: "Offer Declined" });
      expect(await statusOf("AP920")).toBe("Offer Declined");
      expect(await seatsOf("O0020")).toBe(before);
      expect(await noteTypes("U012")).toContain("OfferDeclined"); // CC03 of C003
    });

    test("declining again is blocked", async () => {
      const res = await respond(fatima, "AP920", { action: "decline" });
      expect([res.status, res.body.code]).toEqual([409, "INVALID_STATUS"]);
    });

    test("S15 / TC-O09: accepting closes the other open applications, takes a seat, notifies everyone", async () => {
      const seatsBefore = await seatsOf("O0004");
      const res = await respond(nida, "AP910", { action: "accept" });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({ id: "AP910", status: "Offer Accepted" });
      expect(res.body.data.closedApplications).toEqual(
        expect.arrayContaining([
          { id: "AP911", status: "Offer Declined" },
          { id: "AP912", status: "Withdrawn" },
          { id: "AP913", status: "Withdrawn" },
        ])
      );

      expect(await statusOf("AP910")).toBe("Offer Accepted");
      expect(await statusOf("AP911")).toBe("Offer Declined");
      expect(await statusOf("AP912")).toBe("Withdrawn");
      expect(await statusOf("AP913")).toBe("Withdrawn");
      expect(await statusOf("AP914")).toBe("Rejected"); // not open, untouched
      expect(await seatsOf("O0004")).toBe(seatsBefore + 1);

      expect(await noteTypes("U013")).toContain("OfferAccepted"); // CC04 of C004
      expect(await noteTypes("U014")).toContain("OfferDeclined"); // CC05 of C005 (AP911)
      expect(await noteTypes("U012")).toContain("ApplicationWithdrawn"); // CC03 of C003 (AP912)
      expect(await noteTypes("U011")).toContain("ApplicationWithdrawn"); // CC02 of C002 (AP913)
      expect(await noteTypes("U003")).toContain("AssignMentor"); // College Coordinator
      expect(await noteTypes("U004")).toContain("AssignMentor");
    });

    test("after accepting, no other offer can be accepted and applying is blocked (R5)", async () => {
      const again = await respond(nida, "AP911", { action: "accept" });
      expect(again.status).toBe(409);
      const applyRes = await request(app).post("/api/applications").set("Authorization", `Bearer ${nida}`).send({ opportunityId: "O0019" });
      expect([applyRes.status, applyRes.body.code]).toEqual([409, "ACTIVE_OJT"]);
    });

    test("My OJT shows the accepted offer as waiting for a mentor", async () => {
      const res = await request(app).get("/api/ojt/mine").set("Authorization", `Bearer ${nida}`);
      expect(res.status).toBe(200);
      expect(res.body.data.awaitingAssignment).toMatchObject({ applicationId: "AP910", company: { id: "C004" } });
    });

    txTest("[transaction] seat gone at the last step: everything is rolled back, offer stays Selected", async () => {
      await OJTOpportunity.updateOne({ _id: "O0019" }, { $set: { seatsFilled: 2 } }); // seats 2, now full
      const res = await respond(aman, "AP930", { action: "accept" });
      expect([res.status, res.body.code]).toEqual([409, "SEATS_FULL"]);
      expect(await statusOf("AP930")).toBe("Selected");
      expect(await statusOf("AP931")).toBe("Applied");
      expect(await seatsOf("O0019")).toBe(2);
    });

    txTest("[transaction] two offers answered at the same time: exactly one wins", async () => {
      const [a, b] = await Promise.all([respond(arjun, "AP940", { action: "accept" }), respond(arjun, "AP941", { action: "accept" })]);
      expect([a.status, b.status].sort()).toEqual([200, 409]);
      const accepted = [await statusOf("AP940"), await statusOf("AP941")].filter((s) => s === "Offer Accepted");
      expect(accepted).toHaveLength(1);
    });
  });
});
