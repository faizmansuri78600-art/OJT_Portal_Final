// Kept for old imports. New code: import { getStatusTone } from "./statusColors.js".
export { STATUS_TONE } from "./statusColors.js";

// Website admin pages. Values match backend/src/constants (webSections.js, statuses.js).
export const WEB_SECTIONS = {
  home: ["hero", "highlights", "process"],
  about: ["intro", "vision", "department"],
  contact: ["intro", "officeHours"],
};
export const SECTION_LABELS = { hero: "Hero", highlights: "Highlights", process: "Process", intro: "Introduction", vision: "Vision", department: "Department", officeHours: "Office Hours" };
export const MSG = { NEW: "New", READ: "Read", REPLIED: "Replied", CLOSED: "Closed" };
