import {
  LayoutDashboard, User, Search, FileText, Briefcase, Clock, BookOpen, ClipboardList, Award, Bell, Settings,
  Building2, Users, CheckSquare, Star, UserCheck, UserCog, Activity, Megaphone, Newspaper, BarChart3, Download,
  ScrollText, Globe, FileEdit, Sliders, HelpCircle, Quote, Handshake, Image, Mail, GraduationCap, Home, Info,
} from "lucide-react";
import { ROLES } from "../constants/roles.js";
import { PATHS } from "./paths.js";

// ONE navigation table for sidebar and public navbar. Same structure for every role: groups -> items.
// To add a menu item: add the route to paths.js and AppRoutes.jsx, then one line here. Icons: lucide-react only.
const item = (label, path, icon, end = false) => ({ label, path, icon, end });

export const ROLE_LABEL = {
  [ROLES.STUDENT]: "Student",
  [ROLES.COMPANY]: "Company",
  [ROLES.MENTOR]: "Faculty Mentor",
  [ROLES.COORDINATOR]: "OJT Coordinator",
  [ROLES.ADMIN]: "HOD / Admin",
};

const S = PATHS.STUDENT, C = PATHS.COMPANY, M = PATHS.MENTOR, K = PATHS.COORDINATOR, A = PATHS.ADMIN, W = PATHS.ADMIN.WEBSITE;

export const NAV = {
  [ROLES.STUDENT]: {
    portalName: "Student Portal", home: S.DASHBOARD, notificationsPath: S.NOTIFICATIONS,
    groups: [{ items: [
      item("Dashboard", S.DASHBOARD, LayoutDashboard), item("My Profile", S.PROFILE, User),
      item("Browse OJT", S.BROWSE_OPPORTUNITIES, Search), item("My Applications", S.MY_APPLICATIONS, FileText),
      item("My OJT", S.MY_OJT, Briefcase), item("Attendance", S.ATTENDANCE, Clock),
      item("Weekly Diary", S.WEEKLY_DIARY, BookOpen), item("Reports", S.REPORTS, ClipboardList),
      item("Certificates", S.CERTIFICATES, Award), item("Notifications", S.NOTIFICATIONS, Bell),
      item("Settings", S.SETTINGS, Settings),
    ] }],
  },
  [ROLES.COMPANY]: {
    portalName: "Company Portal", home: C.DASHBOARD, notificationsPath: C.NOTIFICATIONS,
    groups: [{ items: [
      item("Dashboard", C.DASHBOARD, LayoutDashboard), item("Company Profile", C.COMPANY_PROFILE, Building2),
      item("Opportunities", C.MANAGE_OPPORTUNITIES, Briefcase), item("Applications", C.APPLICATIONS, FileText),
      item("Selected Students", C.SELECTED_STUDENTS, Users), item("Attendance Approval", C.ATTENDANCE_APPROVAL, CheckSquare),
      item("Evaluation", C.EVALUATION, Star), item("Certificates", C.CERTIFICATES, Award),
      item("Notifications", C.NOTIFICATIONS, Bell), item("Settings", C.SETTINGS, Settings),
    ] }],
  },
  [ROLES.MENTOR]: {
    portalName: "Faculty Mentor Portal", home: M.DASHBOARD, notificationsPath: M.NOTIFICATIONS,
    groups: [{ items: [
      item("Dashboard", M.DASHBOARD, LayoutDashboard), item("Assigned Students", M.ASSIGNED_STUDENTS, Users),
      item("Diary Review", M.DIARY_REVIEW, BookOpen), item("Report Review", M.REPORT_REVIEW, ClipboardList),
      item("Evaluation", M.EVALUATION, Star), item("Notifications", M.NOTIFICATIONS, Bell),
    ] }],
  },
  [ROLES.COORDINATOR]: {
    portalName: "OJT Coordinator Portal", home: K.DASHBOARD, notificationsPath: K.NOTIFICATIONS,
    groups: [{ items: [
      item("Dashboard", K.DASHBOARD, LayoutDashboard), item("Students", K.STUDENTS, GraduationCap),
      item("Companies", K.COMPANIES, Building2), item("Mentor Assignment", K.MENTOR_ASSIGNMENT, UserCheck),
      item("OJT Tracking", K.TRACKING, Activity), item("Announcements", K.ANNOUNCEMENTS, Megaphone),
      item("News and Events", K.NEWS, Newspaper), item("Reports", K.REPORTS, BarChart3),
      item("Notifications", K.NOTIFICATIONS, Bell),
    ] }],
  },
  [ROLES.ADMIN]: {
    portalName: "HOD / Admin Portal", home: A.DASHBOARD, notificationsPath: W.MESSAGES, // admin has no Notifications page: the bell opens Contact Messages
    groups: [
      { items: [
        item("Dashboard", A.DASHBOARD, LayoutDashboard), item("Manage Users", A.USERS, UserCog),
        item("Analytics", A.ANALYTICS, BarChart3), item("Reports", A.REPORTS, ClipboardList),
        item("Export Data", A.EXPORT_DATA, Download), item("Settings", A.SETTINGS, Settings),
        item("Audit Log", A.AUDIT_LOG, ScrollText),
      ] },
      { title: "Website", items: [
        item("Website Dashboard", W.DASHBOARD, Globe, true), item("Page Content", W.PAGES, FileEdit),
        item("Site Settings", W.SITE, Sliders), item("News and Events", W.NEWS, Newspaper),
        item("FAQs", W.FAQS, HelpCircle), item("Success Stories", W.STORIES, Quote),
        item("Partner Companies", W.PARTNERS, Handshake), item("Media Library", W.MEDIA, Image),
        item("Contact Messages", W.MESSAGES, Mail),
      ] },
    ],
  },
};

// Public navbar (also used in the mobile menu). Order and labels are fixed.
export const PUBLIC_NAV = [
  { label: "Home", path: PATHS.PUBLIC.HOME, icon: Home },
  { label: "About OJT", path: PATHS.PUBLIC.ABOUT, icon: Info },
  { label: "News", path: PATHS.PUBLIC.NEWS, icon: Newspaper },
  { label: "FAQ", path: PATHS.PUBLIC.FAQ, icon: HelpCircle },
  { label: "Success Stories", path: PATHS.PUBLIC.SUCCESS_STORIES, icon: Quote },
  { label: "Contact", path: PATHS.PUBLIC.CONTACT, icon: Mail },
];
