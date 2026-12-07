# 00 PROJECT CORE (read first)

**Project:** AISC OJT Portal, Abeda Inamdar Senior College, Dept. of BCA Science. It moves the full On-the-Job Training (OJT) cycle online:
registration, company approval, opportunities, applications, offer acceptance, mentor assignment, attendance (120 hours),
weekly diary, final report, viva, 100-mark evaluation, certificate.

**Stack:** MERN. React (Vite) frontend, Node.js + Express backend, MongoDB Atlas with Mongoose. JWT auth. No PostgreSQL.
Database: `aisc_ojt_portal_v2` (dev) and `aisc_ojt_portal_v2_test` (tests). Collections already exist with data (see 01_DATABASE.md).

## Roles (exact values stored in `users.role`)
| Module | users.role | Profile collection | API prefix | URL prefix | Backend constant |
|---|---|---|---|---|---|
| Student | Student | students | /students, /applications, /attendance, /diary ... | /student | ROLES.STUDENT |
| Company | CompanyCoordinator | companycoordinators (+ companies) | /company, /companies | /company | ROLES.COMPANY |
| Faculty Mentor | Faculty | faculties | /mentor | /mentor | ROLES.MENTOR |
| College Coordinator | CollegeCoordinator | collegecoordinators | /coordinator | /coordinator | ROLES.COORDINATOR |
| Admin (HOD) | Administrator | administrators | /admin | /admin | ROLES.ADMIN |

The company's login person is the `CompanyCoordinator`. That IS the Company module (there is no separate company sub-role module).
The coordinator who handles an OJT is its supervisor (`assignedojts.supervisorId`).

## Team (Team Leader Faiz, who reviews and merges, plus 7 members: Faizan, Junaid, Safwan, Sameer, Hafsa, Noziya, Ayesha)
Faizan: foundation, models, Admin | Junaid: auth, notifications, jobs, files, certificate PDF | Safwan: Student A |
Sameer: Student B + company attendance approval | Hafsa: Company | Noziya: College Coordinator | Ayesha: Faculty + Announcements.
Frontend: Student = Safwan + Sameer, Company = Hafsa, Faculty = Ayesha, Coordinator = Noziya, Admin = Faizan, Shared/Public/Auth = Junaid.
Frontend design system has NOT arrived yet: do frontend styling only after the team lead says so.

## Registration scenarios
- Student: self-register (name, email, rollNumber unique, department, year, password). users PendingEmail + students verificationStatus Pending. Email verify -> Active. College Coordinator verifies roll no. Until Verified the student cannot apply.
- Company: self-register (company details, contact person, designation, email, password, proof PDF). users PendingEmail + companies approvalStatus Pending + companycoordinators. After email verify only the "Approval Pending" page. Coordinator Approves or Rejects (reason; company can edit and resubmit).
- Faculty, College Coordinator, Administrator: created ONLY by Admin (temporary password, mustChangePassword=true, forced password change on first login). First admin already exists in the database (U001 ahmed.hod@aisc.edu).
- Public register accepts ONLY Student and CompanyCoordinator. Anything else = 400.

## End-to-end flow
1 Admin creates Coordinator and Mentors, sets settings (120 hours, passMark 40). 2 Student registers, verifies email, completes profile + resume.
3 College Coordinator verifies student. 4 Company registers, verifies email, status Pending. 5 Coordinator approves company.
6 Company completes profile, posts opportunity (seats, lastDate). 7 Student applies. 8 Company: Under Review -> Selected (offer, valid 7 days) or Rejected.
9 Student accepts offer (TRANSACTION: Offer Accepted, other open applications Withdrawn, seatsFilled+1). 10 Coordinator assigns mentor
(TRANSACTION: creates assignedojts status Assigned). 11 Company confirms joining (startDate, endDate, supervisor) -> Ongoing.
12 Student marks daily attendance. 13 Company approves/rejects (only approved hours count; approved+pending <= 120).
14 Student submits weekly diary; Mentor approves or requests changes. 15 After 120 approved hours student uploads final report; Mentor reviews.
16 Mentor viva + marks (weekly 15, final 20, viva 15). 17 Company evaluation (performance 20, punctuality 10, hours 20 automatic).
18 Both Submitted -> resultStatus Ready. 19 Coordinator Finalizes (TRANSACTION: totalMarks computed by server, OJT Completed).
20 Company Coordinator issues certificate (only if total >= passMark): server generates PDF. 21 Student downloads certificate.

## Status values (Title Case, exactly as stored)
User: PendingEmail, Active, Suspended | Student.verificationStatus: Pending, Verified, Rejected | Company.approvalStatus: Pending, Approved, Rejected, Suspended |
Opportunity: Draft, Open, Closed | Application: Applied, Under Review, Selected, Offer Accepted, Rejected, Withdrawn, Offer Declined |
AssignedOJT: Assigned, Ongoing, Completed, Terminated, Cancelled | Attendance.status: Present, Half Day, Absent; approvalStatus: Pending, Approved, Rejected |
WeeklyReport: Draft, Submitted, Approved, Changes Requested | FinalReport: Submitted, Approved, Changes Requested |
Evaluation: companyStatus/collegeStatus Draft, Submitted; resultStatus Not Ready, Ready, Finalized | Certificate: Issued, Revoked.

## Marks (100)
Company 50 = hoursMarks 20 (auto: round(20 x approvedHours / requiredHours), max 20) + performanceMarks 20 + punctualityMarks 10.
College 50 = weeklyReportMarks 15 + finalReportMarks 20 + vivaMarks 15. totalMarks = sum, calculated by the SERVER only. Pass mark 40 (settings.passMark).

## Repository layout
backend/src/{config,constants,middleware,models,routes,controllers,services,validators,jobs,utils} | frontend/src/{pages,components,layouts,routes,services,context,hooks,utils,constants,styles} |
database/atlas-data (JSON) | docs (PDFs) | AI_CONTEXT (this folder) | scripts.
Every backend route already exists in backend/src/routes/*.routes.js with final path, role and OWNER comment: replace `todo(...)` with the real controller.
Every frontend page already exists in frontend/src/pages/<role>/ as a placeholder with an OWNER comment.
