// Title Case values exactly as stored in MongoDB. Do not invent new ones.
module.exports = {
  USER: { PENDING_EMAIL: "PendingEmail", ACTIVE: "Active", SUSPENDED: "Suspended" },
  STUDENT: { PENDING: "Pending", VERIFIED: "Verified", REJECTED: "Rejected" },
  COMPANY: { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected", SUSPENDED: "Suspended" },
  OPP: { DRAFT: "Draft", OPEN: "Open", CLOSED: "Closed" },
  APP: {
    APPLIED: "Applied", UNDER_REVIEW: "Under Review", SELECTED: "Selected", OFFER_ACCEPTED: "Offer Accepted",
    REJECTED: "Rejected", WITHDRAWN: "Withdrawn", OFFER_DECLINED: "Offer Declined",
  },
  OJT: { ASSIGNED: "Assigned", ONGOING: "Ongoing", COMPLETED: "Completed", TERMINATED: "Terminated", CANCELLED: "Cancelled" },
  ATT: { PRESENT: "Present", HALF_DAY: "Half Day", ABSENT: "Absent" },
  APPROVAL: { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" },
  DIARY: { DRAFT: "Draft", SUBMITTED: "Submitted", APPROVED: "Approved", CHANGES_REQUESTED: "Changes Requested" },
  REPORT: { SUBMITTED: "Submitted", APPROVED: "Approved", CHANGES_REQUESTED: "Changes Requested" },
  EVAL: { DRAFT: "Draft", SUBMITTED: "Submitted" },
  RESULT: { NOT_READY: "Not Ready", READY: "Ready", FINALIZED: "Finalized" },
  CERT: { ISSUED: "Issued", REVOKED: "Revoked" },
  AUDIENCE: { ALL: "All", STUDENTS: "Students", COMPANIES: "Companies", MENTORS: "Mentors" },
  // ---- Website module (Blueprint v2.3) ----
  WEB: { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" },
  MSG: { NEW: "New", READ: "Read", REPLIED: "Replied", CLOSED: "Closed" },
  NEWS_CATEGORY: { NEWS: "News", EVENT: "Event", NOTICE: "Notice" },
  FAQ_CATEGORY: { GENERAL: "General", STUDENT: "Student", COMPANY: "Company" },
  PAGE_KEY: { HOME: "home", ABOUT: "about", CONTACT: "contact" },
  // statuses that count as an "active placement" (partial unique index on assignedojts.studentId)
  ACTIVE_OJT: ["Assigned", "Ongoing"],
};
