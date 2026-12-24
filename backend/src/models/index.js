const mongoose = require("mongoose");
const { Schema } = mongoose;
const { ROLES } = require("../constants/roles");
const ST = require("../constants/statuses");

const vals = (o) => Object.values(o);

// All models use a STRING _id (U001, S1001 ...) and an explicit collection name.
// attendances is the only collection with an automatic ObjectId _id.
function make(name, collection, def, { stringId = true } = {}) {
  if (mongoose.models[name]) return mongoose.models[name];
  const schema = new Schema(stringId ? { _id: { type: String }, ...def } : def, { collection, versionKey: false });
  return mongoose.model(name, schema);
}

const num = (min, max) => ({ type: Number, min, max, default: null });

module.exports = {
  User: make("User", "users", {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: vals(ROLES), required: true },
    status: { type: String, enum: vals(ST.USER), default: ST.USER.PENDING_EMAIL },
    emailVerified: { type: Boolean, default: false },
    mustChangePassword: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    // used by Junaid for email verification and password reset (store only hashes of tokens)
    verifyTokenHash: String, verifyTokenExpiresAt: Date,
    resetTokenHash: String, resetTokenExpiresAt: Date,
  }),
  Administrator: make("Administrator", "administrators", { userId: { type: String, required: true, unique: true }, name: String }),
  CollegeCoordinator: make("CollegeCoordinator", "collegecoordinators", { userId: { type: String, required: true, unique: true }, name: String, department: String }),
  Faculty: make("Faculty", "faculties", { userId: { type: String, required: true, unique: true }, name: String, department: String, designation: String }),
  Company: make("Company", "companies", {
    verifiedByCoordinatorId: { type: String, default: null },
    companyName: { type: String, required: true },
    street: String, city: String, state: String, zipCode: String, website: String, description: String,
    isVerified: { type: Boolean, default: false },
    approvalStatus: { type: String, enum: vals(ST.COMPANY), default: ST.COMPANY.PENDING },
    rejectReason: { type: String, default: null },
    approvedOn: { type: Date, default: null },
    logoUrl: String, proofUrl: String,
    certificateTemplateUrl: { type: String, default: null },
    certificateLayout: { nameY: Number, detailsY: Number, footerY: Number, color: String },
    companyType: String, industry: String, companySize: String, registrationNumber: String,
  }),
  CompanyCoordinator: make("CompanyCoordinator", "companycoordinators", {
    userId: { type: String, required: true, unique: true }, companyId: { type: String, required: true, index: true },
    name: String, designation: String, phone: String,
  }),
  Student: make("Student", "students", {
    userId: { type: String, required: true, unique: true },
    verifiedByCoordinatorId: { type: String, default: null },
    rollNumber: { type: String, required: true, unique: true },
    name: { type: String, required: true }, department: String,
    cgpa: { type: Number, min: 0, max: 10 },
    profilePhotoUrl: String, resumeUrl: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    verificationStatus: { type: String, enum: vals(ST.STUDENT), default: ST.STUDENT.PENDING },
    rejectReason: { type: String, default: null },
    phone: String, year: String, skills: [String],
    gender: { type: String, enum: ["Male", "Female", "Other"] }, dateOfBirth: Date, address: String,
  }),
  OJTOpportunity: make("OJTOpportunity", "ojtopportunities", {
    companyId: { type: String, required: true }, createdByCoordinatorId: String,
    title: { type: String, required: true }, description: String, skillsRequired: String, duration: String,
    mode: { type: String, enum: ["onsite", "remote", "hybrid"] }, location: String, isPaid: Boolean,
    status: { type: String, enum: vals(ST.OPP), default: ST.OPP.DRAFT },
    postedOn: String, seats: { type: Number, min: 1, required: true }, seatsFilled: { type: Number, min: 0, default: 0 },
    lastDate: String,
  }),
  Application: make("Application", "applications", {
    studentId: { type: String, required: true }, opportunityId: { type: String, required: true },
    status: { type: String, enum: vals(ST.APP), default: ST.APP.APPLIED },
    appliedOn: String, reviewedOn: { type: String, default: null }, coverNote: { type: String, default: null },
    offerExpiresOn: { type: String, default: null }, rejectReason: { type: String, default: null },
  }),
  AssignedOJT: make("AssignedOJT", "assignedojts", {
    applicationId: { type: String, required: true, unique: true },
    studentId: { type: String, required: true }, companyId: { type: String, required: true },
    facultyId: { type: String, required: true }, assignedByCoordinatorId: { type: String, required: true },
    supervisorId: { type: String, default: null }, startDate: { type: String, default: null }, endDate: { type: String, default: null },
    requiredHours: { type: Number, default: 120, min: 1 },
    status: { type: String, enum: vals(ST.OJT), default: ST.OJT.ASSIGNED },
    mentorHistory: [{ _id: false, facultyId: String, from: String, to: String, reason: String }],
    terminateReason: { type: String, default: null },
    terminationRequest: {
      type: new Schema({
        reason: String, requestedOn: Date, requestedByCoordinatorId: String,
        status: { type: String, enum: ["Pending", "Approved", "Declined"], default: "Pending" },
        decidedOn: Date, decidedByCoordinatorId: String,
      }, { _id: false }),
      default: undefined,
    },
  }),
  Attendance: make("Attendance", "attendances", {
    assignedOjtId: { type: String, required: true }, date: { type: String, required: true },
    status: { type: String, enum: vals(ST.ATT), required: true },
    hoursLogged: { type: Number, min: 0, max: 8, required: true },
    approvalStatus: { type: String, enum: vals(ST.APPROVAL), default: ST.APPROVAL.PENDING },
    approvedByCoordinatorId: { type: String, default: null }, rejectReason: { type: String, default: null },
    taskNote: String, addedByCompany: { type: Boolean, default: false },
  }, { stringId: false }),
  WeeklyReport: make("WeeklyReport", "weeklyreports", {
    assignedOjtId: { type: String, required: true }, weekNumber: { type: Number, required: true, min: 1 },
    taskAssigned: String, workCompleted: String, learnings: String, challenges: String, attachmentUrl: { type: String, default: null },
    status: { type: String, enum: vals(ST.DIARY), default: ST.DIARY.DRAFT },
    isLate: { type: Boolean, default: false }, submittedOn: { type: String, default: null }, facultyRemarks: { type: String, default: null },
  }),
  FinalReport: make("FinalReport", "finalreports", {
    assignedOjtId: { type: String, required: true, unique: true }, fileUrl: String, submittedOn: String,
    status: { type: String, enum: vals(ST.REPORT), default: ST.REPORT.SUBMITTED }, facultyRemarks: { type: String, default: null },
  }),
  Evaluation: make("Evaluation", "evaluations", {
    assignedOjtId: { type: String, required: true, unique: true },
    evaluatedByFacultyId: { type: String, default: null }, evaluatedByCoordinatorId: { type: String, default: null },
    hoursMarks: num(0, 20), performanceMarks: num(0, 20), punctualityMarks: num(0, 10),
    weeklyReportMarks: num(0, 15), finalReportMarks: num(0, 20), vivaMarks: num(0, 15), totalMarks: num(0, 100),
    evaluatedOn: { type: String, default: null },
    companyStatus: { type: String, enum: vals(ST.EVAL), default: ST.EVAL.DRAFT },
    collegeStatus: { type: String, enum: vals(ST.EVAL), default: ST.EVAL.DRAFT },
    companySubmittedOn: { type: Date, default: null }, collegeSubmittedOn: { type: Date, default: null },
    resultStatus: { type: String, enum: vals(ST.RESULT), default: ST.RESULT.NOT_READY },
    finalizedByCoordinatorId: { type: String, default: null }, finalizedOn: { type: Date, default: null },
  }),
  Certificate: make("Certificate", "certificates", {
    assignedOjtId: { type: String, required: true, unique: true }, issuedByCoordinatorId: String, issueDate: String,
    certificateUrl: String, status: { type: String, enum: vals(ST.CERT), default: ST.CERT.ISSUED },
    revokedReason: { type: String, default: null }, verifyCode: { type: String, unique: true },
  }),
  Announcement: make("Announcement", "announcements", {
    publishedByCoordinatorId: String, title: { type: String, required: true }, message: String, publishedOn: String,
    audience: { type: String, enum: vals(ST.AUDIENCE), default: ST.AUDIENCE.ALL }, expiresOn: { type: String, default: null },
  }),
  Notification: make("Notification", "notifications", {
    userId: { type: String, required: true }, message: { type: String, required: true }, isRead: { type: Boolean, default: false },
    sentOn: { type: Date, default: Date.now }, type: String, link: String,
  }),
  Counter: make("Counter", "counters", { prefix: String, pad: Number, seq: Number }),
  Setting: make("Setting", "settings", {
    requiredHours: Number, dailyMaxHours: Number, mentorLimit: Number, passMark: Number,
    offerValidityDays: Number, academicYear: String, updatedAt: Date,
  }),
  AuditLog: make("AuditLog", "auditlogs", {
    actorUserId: String, action: String, entity: String, entityId: String,
    before: Schema.Types.Mixed, after: Schema.Types.Mixed, reason: String, at: { type: Date, default: Date.now },
  }),
  // Website module models (Blueprint v2.3): SiteSetting, PageContent, NewsItem, Faq, SuccessStory, PartnerCompany, ContactMessage, MediaFile
  ...require("./website"),
};
