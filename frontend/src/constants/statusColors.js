// ONE status -> tone map for every module. <StatusBadge status="Approved" /> uses it. Never colour a status by hand.
// Status text stays Title Case exactly as stored in the database.
export const STATUS_TONE = {
  // User account
  PendingEmail: "warning", Active: "success", Suspended: "danger",
  // Student verification / Company approval
  Pending: "warning", Verified: "success", Approved: "success", Rejected: "danger",
  // Opportunity
  Draft: "neutral", Open: "success", Closed: "neutral",
  // Application
  Applied: "info", "Under Review": "warning", Selected: "accent", "Offer Accepted": "success",
  Withdrawn: "neutral", "Offer Declined": "neutral",
  // Placement
  Assigned: "info", Ongoing: "accent", Completed: "success", Terminated: "danger", Cancelled: "neutral",
  // Attendance
  Present: "success", "Half Day": "warning", Absent: "danger",
  // Diary / final report
  Submitted: "info", "Changes Requested": "warning",
  // Evaluation result
  "Not Ready": "neutral", Ready: "info", Finalized: "success",
  // Certificate
  Issued: "success", Revoked: "danger",
  // Website content (Draft / Published / Archived) and contact messages
  Published: "success", Archived: "neutral", New: "info", Read: "neutral", Replied: "success",
  // Derived labels used by pages
  Expired: "danger", Late: "warning", "Draft pending": "warning",
};

export const getStatusTone = (status) => STATUS_TONE[status] || "neutral";
