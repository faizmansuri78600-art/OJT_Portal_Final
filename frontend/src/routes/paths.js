
export const PATHS = {
  PUBLIC: {
    HOME: "/",
    ABOUT: "/about",
    CONTACT: "/contact",
    NEWS: "/news",
    NEWS_DETAIL: "/news/:id",
    FAQ: "/faq",
    SUCCESS_STORIES: "/success-stories",
    PARTNERS: "/partners",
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
    DIARY_DETAIL: "/mentor/diary/:id",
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

// Public website menu (same pages as PUBLIC_NAV in navConfig.js)
export const PUBLIC_MENU = [
  { label: "Home", path: PATHS.PUBLIC.HOME },
  { label: "About OJT", path: PATHS.PUBLIC.ABOUT },
  { label: "News", path: PATHS.PUBLIC.NEWS },
  { label: "FAQ", path: PATHS.PUBLIC.FAQ },
  { label: "Success Stories", path: PATHS.PUBLIC.SUCCESS_STORIES },
  { label: "Contact", path: PATHS.PUBLIC.CONTACT },
];

// Main Admin Menu
export const ADMIN_MENU = [
  { label: "Dashboard", path: PATHS.ADMIN.DASHBOARD, end: true },
  { label: "Manage Users", path: PATHS.ADMIN.USERS },
  { label: "Analytics", path: PATHS.ADMIN.ANALYTICS },
  { label: "System Reports", path: PATHS.ADMIN.REPORTS },
  { label: "Export Data", path: PATHS.ADMIN.EXPORT_DATA },
  { label: "System Settings", path: PATHS.ADMIN.SETTINGS },
  { label: "Audit Log", path: PATHS.ADMIN.AUDIT_LOG },
];

// Website Admin Menu
export const ADMIN_WEBSITE_MENU = [
  { label: "Website Dashboard", path: PATHS.ADMIN.WEBSITE.DASHBOARD, end: true },
  { label: "Manage Pages", path: PATHS.ADMIN.WEBSITE.PAGES },
  { label: "Site Settings", path: PATHS.ADMIN.WEBSITE.SITE },
  { label: "Manage News", path: PATHS.ADMIN.WEBSITE.NEWS },
  { label: "Manage FAQs", path: PATHS.ADMIN.WEBSITE.FAQS },
  { label: "Success Stories", path: PATHS.ADMIN.WEBSITE.STORIES },
  { label: "Partners", path: PATHS.ADMIN.WEBSITE.PARTNERS },
  { label: "Media Library", path: PATHS.ADMIN.WEBSITE.MEDIA },
  { label: "Messages", path: PATHS.ADMIN.WEBSITE.MESSAGES },
];

export const buildPath = (pattern, params = {}) =>
  pattern.replace(/:(\w+)/g, (_, key) =>
    encodeURIComponent(params[key] ?? "")
  );

export const newsDetailPath = (id) =>
  buildPath(PATHS.PUBLIC.NEWS_DETAIL, { id });
