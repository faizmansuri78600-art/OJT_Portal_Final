// OWNER: Faizan. Creates the indexes from AISC_OJT_Atlas_Data_Guide.pdf Part 3.
// Run AFTER the data is imported:  npm run db:indexes
const mongoose = require("mongoose");
require("dotenv").config();

const INDEXES = [
  ["users", { email: 1 }, { unique: true }],
  ["students", { userId: 1 }, { unique: true }],
  ["students", { rollNumber: 1 }, { unique: true }],
  ["companycoordinators", { userId: 1 }, { unique: true }],
  ["companycoordinators", { companyId: 1 }, {}],
  ["faculties", { userId: 1 }, { unique: true }],
  ["collegecoordinators", { userId: 1 }, { unique: true }],
  ["administrators", { userId: 1 }, { unique: true }],
  ["ojtopportunities", { status: 1, lastDate: 1 }, {}],
  ["ojtopportunities", { title: "text", description: "text", skillsRequired: "text" }, {}],
  ["applications", { studentId: 1, opportunityId: 1 }, { unique: true }],
  ["applications", { opportunityId: 1 }, {}],
  ["assignedojts", { applicationId: 1 }, { unique: true }],
  // Rule R5: one active placement per student (needs MongoDB 6.0+)
  ["assignedojts", { studentId: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["Assigned", "Ongoing"] } } }],
  ["assignedojts", { facultyId: 1 }, {}],
  ["assignedojts", { companyId: 1 }, {}],
  ["attendances", { assignedOjtId: 1, date: 1 }, { unique: true }],
  ["weeklyreports", { assignedOjtId: 1, weekNumber: 1 }, { unique: true }],
  ["finalreports", { assignedOjtId: 1 }, { unique: true }],
  ["evaluations", { assignedOjtId: 1 }, { unique: true }],
  ["certificates", { assignedOjtId: 1 }, { unique: true }],
  ["certificates", { verifyCode: 1 }, { unique: true }],
  ["notifications", { userId: 1, isRead: 1, sentOn: -1 }, {}],
  // ---- Website module (Blueprint v2.3, Part J) ----
  ["pagecontents", { pageKey: 1 }, { unique: true }],
  ["mediafiles", { fileName: 1 }, { unique: true }],
  ["newsitems", { status: 1, publishedOn: -1 }, {}],
  ["newsitems", { status: 1, expiresOn: 1 }, {}],
  ["faqs", { status: 1, displayOrder: 1 }, {}],
  ["successstories", { status: 1, displayOrder: 1 }, {}],
  ["partnercompanies", { status: 1, displayOrder: 1 }, {}],
  ["contactmessages", { status: 1, createdAt: -1 }, {}],
];

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  for (const [col, keys, opts] of INDEXES) {
    await db.collection(col).createIndex(keys, opts);
    console.log("ok", col, JSON.stringify(keys));
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
