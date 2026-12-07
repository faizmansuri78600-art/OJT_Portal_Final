# 05 FRONTEND

React 18 + Vite + react-router-dom 6 + axios. The design system has NOT arrived: do not style pages yet. Build structure, data fetching, forms and states first.
Rules: pages call only `services/*.js`; every list has loading/empty/error; statuses shown with the shared StatusBadge (tone map in `constants/statuses.js`); colours only from `styles/tokens.css`; no mock data in finished pages;
role guard = `ProtectedRoute` (the server checks again); logout on 401 is already in `services/api.js`; dates via `utils/formatDate.js` (IST).

| Role | Route | Page file | Owner |
|---|---|---|---|
| public | / | pages/public/Home.jsx | Junaid |
| public | /about | pages/public/About.jsx | Junaid |
| public | /contact | pages/public/Contact.jsx | Junaid |
| auth | /login | pages/auth/Login.jsx | Junaid |
| auth | /register | pages/auth/Register.jsx | Junaid |
| auth | /verify-email/:token | pages/auth/VerifyEmail.jsx | Junaid |
| auth | /forgot-password | pages/auth/ForgotPassword.jsx | Junaid |
| auth | /reset-password/:token | pages/auth/ResetPassword.jsx | Junaid |
| auth | /change-password | pages/auth/ChangePassword.jsx | Junaid |
| shared | /403 | pages/shared/Forbidden.jsx | Junaid |
| shared | * | pages/shared/NotFound.jsx | Junaid |
| student | /student/dashboard | pages/student/Dashboard.jsx | Safwan |
| student | /student/profile | pages/student/Profile.jsx | Safwan |
| student | /student/opportunities | pages/student/BrowseOpportunities.jsx | Safwan |
| student | /student/opportunities/:id | pages/student/OpportunityDetails.jsx | Safwan |
| student | /student/applications | pages/student/MyApplications.jsx | Safwan |
| student | /student/my-ojt | pages/student/MyOJT.jsx | Safwan |
| student | /student/attendance | pages/student/Attendance.jsx | Sameer |
| student | /student/diary | pages/student/WeeklyDiary.jsx | Sameer |
| student | /student/diary/:weekNo | pages/student/DiaryEntry.jsx | Sameer |
| student | /student/reports | pages/student/Reports.jsx | Sameer |
| student | /student/certificates | pages/student/Certificates.jsx | Sameer |
| student | /student/notifications | pages/student/Notifications.jsx | Sameer |
| student | /student/settings | pages/student/Settings.jsx | Sameer |
| company | /company/pending | pages/company/ApprovalPending.jsx | Hafsa |
| company | /company/dashboard | pages/company/Dashboard.jsx | Hafsa |
| company | /company/profile | pages/company/CompanyProfile.jsx | Hafsa |
| company | /company/opportunities | pages/company/ManageOpportunities.jsx | Hafsa |
| company | /company/opportunities/new | pages/company/PostOpportunity.jsx | Hafsa |
| company | /company/opportunities/:id/edit | pages/company/EditOpportunity.jsx | Hafsa |
| company | /company/applications | pages/company/Applications.jsx | Hafsa |
| company | /company/applications/:id | pages/company/ApplicantDetail.jsx | Hafsa |
| company | /company/students | pages/company/SelectedStudents.jsx | Hafsa |
| company | /company/attendance | pages/company/AttendanceApproval.jsx | Hafsa |
| company | /company/evaluation | pages/company/Evaluation.jsx | Hafsa |
| company | /company/certificates | pages/company/Certificates.jsx | Hafsa |
| company | /company/notifications | pages/company/Notifications.jsx | Hafsa |
| company | /company/settings | pages/company/Settings.jsx | Hafsa |
| mentor | /mentor/dashboard | pages/mentor/Dashboard.jsx | Ayesha |
| mentor | /mentor/students | pages/mentor/AssignedStudents.jsx | Ayesha |
| mentor | /mentor/students/:id | pages/mentor/StudentDetail.jsx | Ayesha |
| mentor | /mentor/diary | pages/mentor/DiaryReview.jsx | Ayesha |
| mentor | /mentor/reports | pages/mentor/ReportReview.jsx | Ayesha |
| mentor | /mentor/evaluation | pages/mentor/Evaluation.jsx | Ayesha |
| mentor | /mentor/notifications | pages/mentor/Notifications.jsx | Ayesha |
| coordinator | /coordinator/dashboard | pages/coordinator/Dashboard.jsx | Noziya |
| coordinator | /coordinator/students | pages/coordinator/Students.jsx | Noziya |
| coordinator | /coordinator/companies | pages/coordinator/Companies.jsx | Noziya |
| coordinator | /coordinator/mentors | pages/coordinator/MentorAssignment.jsx | Noziya |
| coordinator | /coordinator/tracking | pages/coordinator/Tracking.jsx | Noziya |
| coordinator | /coordinator/announcements | pages/coordinator/Announcements.jsx | Noziya |
| coordinator | /coordinator/reports | pages/coordinator/Reports.jsx | Noziya |
| coordinator | /coordinator/notifications | pages/coordinator/Notifications.jsx | Noziya |
| admin | /admin/dashboard | pages/admin/Dashboard.jsx | Faizan |
| admin | /admin/users | pages/admin/Users.jsx | Faizan |
| admin | /admin/analytics | pages/admin/Analytics.jsx | Faizan |
| admin | /admin/reports | pages/admin/Reports.jsx | Faizan |
| admin | /admin/export | pages/admin/ExportData.jsx | Faizan |
| admin | /admin/settings | pages/admin/Settings.jsx | Faizan |
| admin | /admin/audit-log | pages/admin/AuditLog.jsx | Faizan |
