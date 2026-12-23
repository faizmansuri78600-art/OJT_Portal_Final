
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute.jsx";
import { ROLES } from "../constants/roles.js";

// Layouts
import PublicLayout from "../layouts/PublicLayout.jsx";
import AuthLayout from "../layouts/AuthLayout.jsx";
import StudentLayout from "../layouts/StudentLayout.jsx";
import CompanyLayout from "../layouts/CompanyLayout.jsx";
import MentorLayout from "../layouts/MentorLayout.jsx";
import CoordinatorLayout from "../layouts/CoordinatorLayout.jsx";
import AdminLayout from "../layouts/AdminLayout.jsx";

// Development components
import DesignGallery from "../pages/design/DesignGallery.jsx";
import CompanyGate from "../components/company/CompanyGate.jsx";

// Public pages
import PublicHome from "../pages/public/Home.jsx";
import PublicAbout from "../pages/public/About.jsx";
import PublicContact from "../pages/public/Contact.jsx";
import PublicNews from "../pages/public/News.jsx";
import PublicNewsDetail from "../pages/public/NewsDetail.jsx";
import PublicFaq from "../pages/public/Faq.jsx";
import PublicPartners from "../pages/public/Partners.jsx";
import PublicSuccessStories from "../pages/public/SuccessStories.jsx";

// Authentication pages
import AuthLogin from "../pages/auth/Login.jsx";
import AuthRegister from "../pages/auth/Register.jsx";
import AuthVerifyEmail from "../pages/auth/VerifyEmail.jsx";
import AuthForgotPassword from "../pages/auth/ForgotPassword.jsx";
import AuthResetPassword from "../pages/auth/ResetPassword.jsx";
import AuthChangePassword from "../pages/auth/ChangePassword.jsx";

// Shared pages
import SharedForbidden from "../pages/shared/Forbidden.jsx";
import SharedNotFound from "../pages/shared/NotFound.jsx";

// Student pages
import StudentDashboard from "../pages/student/Dashboard.jsx";
import StudentProfile from "../pages/student/Profile.jsx";
import StudentBrowseOpportunities from "../pages/student/BrowseOpportunities.jsx";
import StudentOpportunityDetails from "../pages/student/OpportunityDetails.jsx";
import StudentMyApplications from "../pages/student/MyApplications.jsx";
import StudentMyOJT from "../pages/student/MyOJT.jsx";
import StudentAttendance from "../pages/student/Attendance.jsx";
import StudentWeeklyDiary from "../pages/student/WeeklyDiary.jsx";
import StudentDiaryEntry from "../pages/student/DiaryEntry.jsx";
import StudentReports from "../pages/student/Reports.jsx";
import StudentCertificates from "../pages/student/Certificates.jsx";
import StudentNotifications from "../pages/student/Notifications.jsx";
import StudentSettings from "../pages/student/Settings.jsx";

// Company pages
import CompanyApprovalPending from "../pages/company/ApprovalPending.jsx";
import CompanyDashboard from "../pages/company/Dashboard.jsx";
import CompanyCompanyProfile from "../pages/company/CompanyProfile.jsx";
import CompanyManageOpportunities from "../pages/company/ManageOpportunities.jsx";
import CompanyPostOpportunity from "../pages/company/PostOpportunity.jsx";
import CompanyEditOpportunity from "../pages/company/EditOpportunity.jsx";
import CompanyApplications from "../pages/company/Applications.jsx";
import CompanyApplicantDetail from "../pages/company/ApplicantDetail.jsx";
import CompanySelectedStudents from "../pages/company/SelectedStudents.jsx";
import CompanyAttendanceApproval from "../pages/company/AttendanceApproval.jsx";
import CompanyEvaluation from "../pages/company/Evaluation.jsx";
import CompanyCertificates from "../pages/company/Certificates.jsx";
import CompanyNotifications from "../pages/company/Notifications.jsx";
import CompanySettings from "../pages/company/Settings.jsx";

// Mentor pages
import MentorDashboard from "../pages/mentor/Dashboard.jsx";
import MentorAssignedStudents from "../pages/mentor/AssignedStudents.jsx";
import MentorStudentDetail from "../pages/mentor/StudentDetail.jsx";
import MentorDiaryReview from "../pages/mentor/DiaryReview.jsx";
import MentorDiaryDetail from "../pages/mentor/DiaryDetail.jsx";
import MentorReportReview from "../pages/mentor/ReportReview.jsx";
import MentorEvaluation from "../pages/mentor/Evaluation.jsx";
import MentorNotifications from "../pages/mentor/Notifications.jsx";

// Coordinator pages
import CoordinatorDashboard from "../pages/coordinator/Dashboard.jsx";
import CoordinatorStudents from "../pages/coordinator/Students.jsx";
import CoordinatorCompanies from "../pages/coordinator/Companies.jsx";
import CoordinatorMentorAssignment from "../pages/coordinator/MentorAssignment.jsx";
import CoordinatorTracking from "../pages/coordinator/Tracking.jsx";
import CoordinatorAnnouncements from "../pages/coordinator/Announcements.jsx";
import CoordinatorNews from "../pages/coordinator/News.jsx";
import CoordinatorReports from "../pages/coordinator/Reports.jsx";
import CoordinatorNotifications from "../pages/coordinator/Notifications.jsx";

// Admin pages
import AdminDashboard from "../pages/admin/Dashboard.jsx";
import AdminUsers from "../pages/admin/Users.jsx";
import AdminAnalytics from "../pages/admin/Analytics.jsx";
import AdminReports from "../pages/admin/Reports.jsx";
import AdminExportData from "../pages/admin/ExportData.jsx";
import AdminSettings from "../pages/admin/Settings.jsx";
import AdminAuditLog from "../pages/admin/AuditLog.jsx";

// Admin website pages
import WebsiteDashboard from "../pages/admin/website/WebsiteDashboard.jsx";
import WebsitePageContent from "../pages/admin/website/PageContent.jsx";
import WebsiteSiteSettings from "../pages/admin/website/SiteSettings.jsx";
import WebsiteNewsEvents from "../pages/admin/website/NewsEvents.jsx";
import WebsiteFaqs from "../pages/admin/website/Faqs.jsx";
import WebsiteSuccessStories from "../pages/admin/website/SuccessStories.jsx";
import WebsitePartnerCompanies from "../pages/admin/website/PartnerCompanies.jsx";
import WebsiteMediaLibrary from "../pages/admin/website/MediaLibrary.jsx";
import WebsiteContactMessages from "../pages/admin/website/ContactMessages.jsx";

export default function AppRoutes() {
  return (
    <Routes>

      {/* PUBLIC WEBSITE */}
      <Route element={<PublicLayout />}>

        <Route path="/" element={<PublicHome />} />

        <Route path="/about" element={<PublicAbout />} />

        <Route path="/contact" element={<PublicContact />} />

        <Route path="/news" element={<PublicNews />} />

        <Route
          path="/news/:id"
          element={<PublicNewsDetail />}
        />

        <Route path="/faq" element={<PublicFaq />} />

        <Route
          path="/success-stories"
          element={<PublicSuccessStories />}
        />

        <Route
          path="/partners"
          element={<PublicPartners />}
        />

        {/* Forbidden */}
        <Route
          path="/403"
          element={<SharedForbidden />}
        />

        {/* Not Found */}
        <Route
          path="*"
          element={<SharedNotFound />}
        />

      </Route>

      {/* AUTHENTICATION */}
      <Route path="/login" element={<AuthLogin />} />

      <Route element={<AuthLayout />}>

        {/* Login */}
        <Route
          path="/login"
          element={<AuthLogin />}
        />

        {/* Register */}
        <Route
          path="/register"
          element={<AuthRegister />}
        />

        {/* Verify Email */}
        <Route
          path="/verify-email/:token"
          element={<AuthVerifyEmail />}
        />

        {/* Forgot Password */}
        <Route
          path="/forgot-password"
          element={<AuthForgotPassword />}
        />

        {/* Reset Password */}
        <Route
          path="/reset-password/:token"
          element={<AuthResetPassword />}
        />

        {/* Change Password */}
        <Route
          path="/change-password"
          element={<AuthChangePassword />}
        />

      </Route>

      {/* SHARED */}
      <Route path="/403" element={<SharedForbidden />} />

      {/* TEMPORARY ADMIN PREVIEW - DEVELOPMENT ONLY */}
      {import.meta.env.DEV && (
        <Route path="/admin-preview" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
        </Route>
      )}

      {/* STUDENT */}
      <Route
        path="/student"
        element={<ProtectedRoute allowedRole={ROLES.STUDENT} />}
      >
        <Route element={<StudentLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route
            path="opportunities"
            element={<StudentBrowseOpportunities />}
          />
          <Route
            path="opportunities/:id"
            element={<StudentOpportunityDetails />}
          />
          <Route path="applications" element={<StudentMyApplications />} />
          <Route path="my-ojt" element={<StudentMyOJT />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="diary" element={<StudentWeeklyDiary />} />
          <Route path="diary/:weekNo" element={<StudentDiaryEntry />} />
          <Route path="reports" element={<StudentReports />} />
          <Route path="certificates" element={<StudentCertificates />} />
          <Route path="notifications" element={<StudentNotifications />} />
          <Route path="settings" element={<StudentSettings />} />
        </Route>
      </Route>

      {/* COMPANY */}
      <Route
        path="/company"
        element={<ProtectedRoute allowedRole={ROLES.COMPANY} />}
      >
        <Route element={<CompanyLayout />}>

          <Route element={<CompanyGate />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="pending" element={<CompanyApprovalPending />} />
            <Route path="dashboard" element={<CompanyDashboard />} />
            <Route path="profile" element={<CompanyCompanyProfile />} />
            <Route
              path="opportunities"
              element={<CompanyManageOpportunities />}
            />
            <Route
              path="opportunities/new"
              element={<CompanyPostOpportunity />}
            />
            <Route
              path="opportunities/:id/edit"
              element={<CompanyEditOpportunity />}
            />
            <Route path="applications" element={<CompanyApplications />} />
            <Route
              path="applications/:id"
              element={<CompanyApplicantDetail />}
            />
            <Route path="students" element={<CompanySelectedStudents />} />
            <Route
              path="attendance"
              element={<CompanyAttendanceApproval />}
            />
            <Route path="evaluation" element={<CompanyEvaluation />} />
            <Route path="certificates" element={<CompanyCertificates />} />
            <Route
              path="notifications"
              element={<CompanyNotifications />}
            />
            <Route path="settings" element={<CompanySettings />} />
          </Route>
        </Route>
      </Route>

      {/* FACULTY / MENTOR */}
      <Route
        path="/mentor"
        element={<ProtectedRoute allowedRole={ROLES.MENTOR} />}
      >
        <Route element={<MentorLayout />}>

          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />

          <Route
            path="dashboard"
            element={<MentorDashboard />}
          />

          <Route
            path="students"
            element={<MentorAssignedStudents />}
          />

          <Route
            path="students/:id"
            element={<MentorStudentDetail />}
          />

          <Route
            path="diary"
            element={<MentorDiaryReview />}
          />

          <Route
            path="diary/:id"
            element={<MentorDiaryDetail />}
          />

          <Route
            path="reports"
            element={<MentorReportReview />}
          />

          <Route
            path="evaluation"
            element={<MentorEvaluation />}
          />

          <Route
            path="notifications"
            element={<MentorNotifications />}
          />

        </Route>
      </Route>

      {/* COLLEGE COORDINATOR */}
      <Route
        path="/coordinator"
        element={<ProtectedRoute allowedRole={ROLES.COORDINATOR} />}
      >
        <Route element={<CoordinatorLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CoordinatorDashboard />} />
          <Route path="students" element={<CoordinatorStudents />} />
          <Route path="companies" element={<CoordinatorCompanies />} />
          <Route
            path="mentors"
            element={<CoordinatorMentorAssignment />}
          />
          <Route path="tracking" element={<CoordinatorTracking />} />
          <Route
            path="announcements"
            element={<CoordinatorAnnouncements />}
          />
          <Route path="news" element={<CoordinatorNews />} />
          <Route path="reports" element={<CoordinatorReports />} />
          <Route
            path="notifications"
            element={<CoordinatorNotifications />}
          />
        </Route>
      </Route>

      {/* ADMIN ROUTES */}
      <Route
        path="/admin"
        element={
          import.meta.env.DEV ? (
            <AdminLayout />
          ) : (
            <ProtectedRoute allowedRole={ROLES.ADMIN} />
          )
        }
      >
        {import.meta.env.DEV ? (
          <>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="export" element={<AdminExportData />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="audit-log" element={<AdminAuditLog />} />

            <Route path="website" element={<WebsiteDashboard />} />
            <Route path="website/pages" element={<WebsitePageContent />} />
            <Route path="website/site" element={<WebsiteSiteSettings />} />
            <Route path="website/news" element={<WebsiteNewsEvents />} />
            <Route path="website/faqs" element={<WebsiteFaqs />} />
            <Route
              path="website/stories"
              element={<WebsiteSuccessStories />}
            />
            <Route
              path="website/partners"
              element={<WebsitePartnerCompanies />}
            />
            <Route path="website/media" element={<WebsiteMediaLibrary />} />
            <Route
              path="website/messages"
              element={<WebsiteContactMessages />}
            />
          </>
        ) : (
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="export" element={<AdminExportData />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="audit-log" element={<AdminAuditLog />} />

            <Route path="website" element={<WebsiteDashboard />} />
            <Route path="website/pages" element={<WebsitePageContent />} />
            <Route path="website/site" element={<WebsiteSiteSettings />} />
            <Route path="website/news" element={<WebsiteNewsEvents />} />
            <Route path="website/faqs" element={<WebsiteFaqs />} />
            <Route
              path="website/stories"
              element={<WebsiteSuccessStories />}
            />
            <Route
              path="website/partners"
              element={<WebsitePartnerCompanies />}
            />
            <Route path="website/media" element={<WebsiteMediaLibrary />} />
            <Route
              path="website/messages"
              element={<WebsiteContactMessages />}
            />
          </Route>
        )}
      </Route>

      {/* DESIGN GALLERY - DEVELOPMENT ONLY */}
      {import.meta.env.DEV && (
        <Route path="/design" element={<DesignGallery />} />
      )}

      {/* NOT FOUND */}
      <Route path="*" element={<SharedNotFound />} />

    </Routes>
  );
}
