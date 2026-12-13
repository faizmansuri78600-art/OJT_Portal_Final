// Same values as the backend (Title Case). Badge colours come from ONE map, here.
export const STATUS_TONE = {
  Applied: "info", "Under Review": "warning", Selected: "success", "Offer Accepted": "success",
  Rejected: "danger", Withdrawn: "muted", "Offer Declined": "muted",
  Assigned: "info", Ongoing: "info", Completed: "success", Terminated: "danger", Cancelled: "muted",
  Pending: "warning", Approved: "success", Verified: "success", Suspended: "danger",
  Draft: "muted", Submitted: "info", "Changes Requested": "warning",
  Open: "success", Closed: "muted",
  Published: "success", Archived: "muted", New: "warning", Read: "info", Replied: "success", "Not Ready": "muted", Ready: "info", Finalized: "success", Issued: "success", Revoked: "danger", Expired: "danger",
};

// Website module (same values as backend constants/statuses.js)
export const WEB = { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" };
export const MSG = { NEW: "New", READ: "Read", REPLIED: "Replied", CLOSED: "Closed" };
export const NEWS_CATEGORY = { NEWS: "News", EVENT: "Event", NOTICE: "Notice" };
export const FAQ_CATEGORY = { GENERAL: "General", STUDENT: "Student", COMPANY: "Company" };
export const PAGE_KEY = { HOME: "home", ABOUT: "about", CONTACT: "contact" };
export const WEB_SECTIONS = {
  home: ["hero", "highlights", "process"],
  about: ["intro", "vision", "department"],
  contact: ["intro", "officeHours"],
};

// Friendly names of the fixed section keys (the keys themselves cannot be invented, Blueprint 7.6.1).
export const SECTION_LABELS = {
  hero: "Hero (top banner)", highlights: "Highlights", process: "How it works",
  intro: "Introduction", vision: "Vision", department: "Department", officeHours: "Office hours",
};
