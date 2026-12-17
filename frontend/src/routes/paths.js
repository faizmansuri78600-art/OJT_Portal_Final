// ONE place for every URL. Sidebar (navConfig.js) and router (AppRoutes.jsx) both read from here. Never type a URL in a page:
//   import { PATHS, buildPath } from "../../routes/paths.js";   navigate(buildPath(PATHS.STUDENT.DIARY_ENTRY, { weekNo: 3 }))
export const PATHS = {
  PUBLIC: {
    HOME: "/",
    ABOUT: "/about",
    CONTACT: "/contact",
    NEWS: "/news",
    NEWS_DETAIL: "/news/:id",
    FAQ: "/faq",
    SUCCESS_STORIES: "/success-stories",
  },
  AUTH: {
    LOGIN: "/login",
    REGISTER: "/register",
    VERIFY_EMAIL: "/verify-email/:token",
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password/:token",
    CHANGE_PASSWORD: "/change-password",
  },
  STUDENT: {
    DASHBOARD: "/student/dashboard",
    PROFILE: "/student/profile",
    BROWSE_OPPORTUNITIES: "/student/opportunities",
    OPPORTUNITY_DETAILS: "/student/opportunities/:id",
    MY_APPLICATIONS: "/student/applications",
    MY_OJT: "/student/my-ojt",
    ATTENDANCE: "/student/attendance",
    WEEKLY_DIARY: "/student/diary",
    DIARY_ENTRY: "/student/diary/:weekNo",
    REPORTS: "/student/reports",
    CERTIFICATES: "/student/certificates",
    NOTIFICATIONS: "/student/notifications",
    SETTINGS: "/student/settings",
  },
  COMPANY: {
    APPROVAL_PENDING: "/company/pending",
    DASHBOARD: "/company/dashboard",
    COMPANY_PROFILE: "/company/profile",
    MANAGE_OPPORTUNITIES: "/company/opportunities",
    POST_OPPORTUNITY: "/company/opportunities/new",
    EDIT_OPPORTUNITY: "/company/opportunities/:id/edit",
    APPLICATIONS: "/company/applications",
    APPLICANT_DETAIL: "/company/applications/:id",
    SELECTED_STUDENTS: "/company/students",
    ATTENDANCE_APPROVAL: "/company/attendance",
    EVALUATION: "/company/evaluation",
    CERTIFICATES: "/company/certificates",
    NOTIFICATIONS: "/company/notifications",
    SETTINGS: "/company/settings",
  },
  MENTOR: {
    DASHBOARD: "/mentor/dashboard",
    ASSIGNED_STUDENTS: "/mentor/students",
    STUDENT_DETAIL: "/mentor/students/:id",
    DIARY_REVIEW: "/mentor/diary",
    REPORT_REVIEW: "/mentor/reports",
    EVALUATION: "/mentor/evaluation",
    NOTIFICATIONS: "/mentor/notifications",
  },
  COORDINATOR: {
    DASHBOARD: "/coordinator/dashboard",
    STUDENTS: "/coordinator/students",
    COMPANIES: "/coordinator/companies",
    MENTOR_ASSIGNMENT: "/coordinator/mentors",
    TRACKING: "/coordinator/tracking",
    ANNOUNCEMENTS: "/coordinator/announcements",
    NEWS: "/coordinator/news",
    REPORTS: "/coordinator/reports",
    NOTIFICATIONS: "/coordinator/notifications",
  },
  ADMIN: {
    DASHBOARD: "/admin/dashboard",
    USERS: "/admin/users",
    ANALYTICS: "/admin/analytics",
    REPORTS: "/admin/reports",
    EXPORT_DATA: "/admin/export",
    SETTINGS: "/admin/settings",
    AUDIT_LOG: "/admin/audit-log",
    WEBSITE: {
      DASHBOARD: "/admin/website",
      PAGES: "/admin/website/pages",
      SITE: "/admin/website/site",
      NEWS: "/admin/website/news",
      FAQS: "/admin/website/faqs",
      STORIES: "/admin/website/stories",
      PARTNERS: "/admin/website/partners",
      MEDIA: "/admin/website/media",
      MESSAGES: "/admin/website/messages",
    },
  },
};

// buildPath("/student/diary/:weekNo", { weekNo: 3 }) -> "/student/diary/3"
export const buildPath = (pattern, params = {}) =>
  pattern.replace(/:(\w+)/g, (_, key) => encodeURIComponent(params[key] ?? ""));

// Used by the public Home page: /news/NW001
export const newsDetailPath = (id) => buildPath(PATHS.PUBLIC.NEWS_DETAIL, { id });
