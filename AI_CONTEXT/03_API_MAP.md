# 03 API MAP (final paths, base `/api`)

Access: PUBLIC = no token | ALL = any logged-in user | otherwise the role constants allowed. Owner = who builds it.

| Owner | Method | Path | Access | Rule / note |
|---|---|---|---|---|
| Junaid | POST | /auth/register | PUBLIC | Student or CompanyCoordinator only. users + profile in ONE transaction. Send verification mail. |
| Junaid | POST | /auth/login | PUBLIC | Rate limited. Generic error message. Returns token + {id,name,email,role}. |
| Junaid | GET | /auth/verify-email/:token | PUBLIC | Activates account (PendingEmail -> Active). Token valid 24h. |
| Junaid | POST | /auth/resend-verification | PUBLIC | Generic response. |
| Junaid | POST | /auth/forgot-password | PUBLIC | Same message whether email exists or not. Link valid 30 min. |
| Junaid | POST | /auth/reset-password | PUBLIC | One-time token. |
| Junaid | GET | /auth/me | ALL | Current user + profile. |
| Junaid | POST | /auth/change-password | ALL | Clears mustChangePassword. |
| Junaid | POST | /auth/logout | ALL | Client clears token. |
| Junaid | GET | /notifications | ALL | Own notifications only, newest first, paginated. |
| Junaid | PATCH | /notifications/:id/read | ALL | Owner only. |
| Junaid | PATCH | /notifications/read-all | ALL | Own only. |
| Junaid | GET | /files/:folder/:name | ALL | Private file serving with ownership check (resumes, proofs, reports, certificates). |
| Faizan | GET | /admin/dashboard | ADMIN | Counts for admin dashboard. |
| Faizan | GET | /admin/users | ADMIN | Filters: role, status; pagination. |
| Faizan | POST | /admin/users | ADMIN | Create Faculty / CollegeCoordinator / Administrator (user + profile, temp password, mustChangePassword). |
| Faizan | PATCH | /admin/users/:id | ADMIN | Suspend / reactivate / soft-delete. Last admin and self cannot be suspended or deleted. |
| Faizan | POST | /admin/users/:id/reset-password | ADMIN | Temp password + mustChangePassword. |
| Faizan | GET | /admin/analytics | ADMIN | Totals + department-wise and company-wise charts data. |
| Faizan | GET | /admin/reports | ADMIN | System-wide reports. |
| Faizan | GET | /admin/export/:type | ADMIN | CSV export: users, applications, ojt, evaluations. |
| Faizan | GET | /admin/settings | ADMIN | settings document _id=global. |
| Faizan | PUT | /admin/settings | ADMIN | Affects NEW placements only. Writes audit log. |
| Faizan | GET | /admin/audit-log | ADMIN | Append-only log. |
| Faizan | POST | /admin/overrides/company/:id/reopen | ADMIN | Reason required. Audit log. |
| Faizan | POST | /admin/overrides/evaluation/:ojtId/unlock | ADMIN | Reason required. Audit log. |
| Faizan | PATCH | /certificates/:id/revoke | ADMIN | Reason required. status=Revoked. Audit log. |
| Safwan | GET | /students/me | STUDENT | Own profile. |
| Safwan | PUT | /students/me | STUDENT | Update own profile (not isVerified / verificationStatus). |
| Safwan | POST | /students/me/resume | STUDENT | PDF/DOCX max 5 MB, stored privately. |
| Safwan | GET | /opportunities | STUDENT,COMPANY,COORDINATOR,ADMIN | Student sees only Open + approved company + before lastDate + seats left. Filters + pagination. |
| Safwan | GET | /opportunities/:id | STUDENT,COMPANY,COORDINATOR,ADMIN | Details. Company sees only own. |
| Safwan | POST | /applications | STUDENT | Rules R3,R4,R5: verified, resume, no duplicate, no active placement, opportunity open, seats left. |
| Safwan | GET | /applications/mine | STUDENT | Own applications with status. |
| Safwan | PATCH | /applications/:id/withdraw | STUDENT | Only before Selected. |
| Safwan | PATCH | /applications/:id/respond | STUDENT | accept|decline. Accept = TRANSACTION: Offer Accepted, other open applications Withdrawn, seatsFilled+1, notify. |
| Safwan | GET | /ojt/mine | STUDENT | Own placement (company, supervisor, mentor, dates, hours progress). |
| Sameer | GET | /students/me/dashboard | STUDENT | Stats: hours progress, pending diary, notifications count. |
| Sameer | POST | /attendance | STUDENT | R10: OJT Ongoing, today (IST) only, one per date, approved+pending <= requiredHours. |
| Sameer | PUT | /attendance/:id | STUDENT | Edit own entry while Pending, or correct a Rejected one. |
| Sameer | GET | /attendance/mine | STUDENT | History + summary (approved hours). |
| Sameer | GET | /diary/mine | STUDENT | Own weekly reports. |
| Sameer | POST | /diary | STUDENT | Create draft for a week (weekNumber from startDate). |
| Sameer | PUT | /diary/:id | STUDENT | Editable only in Draft or Changes Requested. |
| Sameer | POST | /diary/:id/submit | STUDENT | Submitted; isLate if after Sunday 23:59 IST; notify mentor. |
| Sameer | POST | /reports/final | STUDENT | R11: only when approved hours >= requiredHours. PDF/DOCX max 10 MB. |
| Sameer | GET | /reports/mine | STUDENT | Final report + status + remarks. |
| Sameer | GET | /certificates/mine | STUDENT | Own certificates. |
| Sameer | GET | /certificates/:id/download | STUDENT,COMPANY,MENTOR,COORDINATOR,ADMIN | Ownership check (student of placement, issuing company coordinator, assigned mentor, coordinator, admin). |
| Sameer | GET | /company/attendance | COMPANY | Pending entries for own company placements, grouped by student/date. |
| Sameer | PATCH | /company/attendance/:id | COMPANY | approve|reject (reason required). Own company only. |
| Sameer | POST | /company/attendance | COMPANY | Add missed entry for a student (addedByCompany=true, remark). |
| Hafsa | GET | /company/dashboard | COMPANY | Counts: applicants, pending attendance, ongoing students. |
| Hafsa | GET | /companies/me | COMPANY | Own company + coordinator. |
| Hafsa | PUT | /companies/me | COMPANY | Update profile, logo, proof. |
| Hafsa | GET | /companies/me/coordinators | COMPANY | Colleagues who can be chosen as supervisor. |
| Hafsa | GET | /company/opportunities | COMPANY | Own opportunities with applicant counts. |
| Hafsa | POST | /opportunities | COMPANY | Only approved company (403 otherwise). Draft or Open. |
| Hafsa | PUT | /opportunities/:id | COMPANY | Own only. Seats cannot go below seatsFilled. |
| Hafsa | PATCH | /opportunities/:id/publish | COMPANY | Draft -> Open. |
| Hafsa | PATCH | /opportunities/:id/close | COMPANY | Stops new applications only. No delete if applications exist. |
| Hafsa | GET | /company/applications | COMPANY | Own opportunities only; filters. |
| Hafsa | GET | /company/applications/:id | COMPANY | Applicant detail + resume link. |
| Hafsa | PATCH | /company/applications/:id/status | COMPANY | Under Review -> Selected | Rejected (reason). Selected blocked if seats full; sets offerExpiresOn. |
| Hafsa | GET | /company/ojt | COMPANY | Own placements (Assigned/Ongoing/Completed...). |
| Hafsa | PATCH | /company/ojt/:id/confirm-joining | COMPANY | Needs mentor assigned. startDate, endDate, supervisorId of SAME company. Assigned -> Ongoing. |
| Hafsa | POST | /company/ojt/:id/request-termination | COMPANY | Reason required. Coordinator decides. |
| Hafsa | GET | /company/evaluations/:ojtId | COMPANY | Own evaluation draft/submitted. |
| Hafsa | PUT | /company/evaluations/:ojtId | COMPANY | Performance 0-20, Punctuality 0-10. hoursMarks computed by server. |
| Hafsa | POST | /company/evaluations/:ojtId/submit | COMPANY | companyStatus=Submitted; if collegeStatus also Submitted -> resultStatus Ready; notify coordinator. |
| Hafsa | POST | /company/certificates/:ojtId/issue | COMPANY | Only if resultStatus=Finalized and totalMarks >= passMark and OJT Completed. Generates PDF (Junaid's util). |
| Noziya | GET | /coordinator/dashboard | COORDINATOR | Pending counts and quick stats. |
| Noziya | GET | /coordinator/students | COORDINATOR | Filter by verificationStatus. |
| Noziya | PATCH | /coordinator/students/:id/verify | COORDINATOR | Verify | Reject (reason). Keep isVerified in sync. |
| Noziya | GET | /coordinator/companies | COORDINATOR | Filter by approvalStatus; includes proof link. |
| Noziya | PATCH | /coordinator/companies/:id/decision | COORDINATOR | Approve | Reject (reason) | Suspend. Idempotent: second call = 'already processed'. |
| Noziya | GET | /coordinator/pending-assignments | COORDINATOR | Applications in status Offer Accepted with no placement yet. |
| Noziya | GET | /coordinator/mentors | COORDINATOR | Mentors with current active load. |
| Noziya | POST | /coordinator/mentor-assignments | COORDINATOR | TRANSACTION: check mentorLimit, create assignedojts (Assigned) with studentId, companyId, requiredHours, notify. |
| Noziya | PATCH | /coordinator/mentor-assignments/:ojtId | COORDINATOR | Reassign with reason; push old mentor into mentorHistory. |
| Noziya | GET | /coordinator/ojt | COORDINATOR | Tracking list with filters (department, company, mentor, status). |
| Noziya | PATCH | /coordinator/ojt/:id | COORDINATOR | extend endDate | terminate (reason) | cancel (before start). |
| Noziya | GET | /coordinator/termination-requests | COORDINATOR | Requests from companies. |
| Noziya | GET | /coordinator/results | COORDINATOR | Evaluations with resultStatus Ready / Finalized. |
| Noziya | POST | /coordinator/results/:ojtId/finalize | COORDINATOR | TRANSACTION: only if Ready; totalMarks = sum (server); resultStatus Finalized; OJT Completed; notify. |
| Noziya | GET | /coordinator/reports | COORDINATOR | Consolidated reports + CSV/PDF export. |
| Ayesha | GET | /mentor/dashboard | MENTOR | Assigned count, pending diaries, pending reports. |
| Ayesha | GET | /mentor/students | MENTOR | Only currently assigned students (Assigned/Ongoing). |
| Ayesha | GET | /mentor/students/:ojtId | MENTOR | Student detail: company, supervisor, hours, diary status. |
| Ayesha | GET | /mentor/diary | MENTOR | Submitted diaries of assigned students; late flag. |
| Ayesha | PATCH | /mentor/diary/:id/review | MENTOR | Approve | Changes Requested (remark mandatory). |
| Ayesha | GET | /mentor/reports | MENTOR | Final reports of assigned students. |
| Ayesha | PATCH | /mentor/reports/:id/review | MENTOR | Approve | Changes Requested (remark mandatory). |
| Ayesha | GET | /mentor/evaluations/:ojtId | MENTOR | Own college evaluation. |
| Ayesha | PUT | /mentor/evaluations/:ojtId | MENTOR | Weekly 0-15, Final 0-20, Viva 0-15. Viva only after final report Approved. |
| Ayesha | POST | /mentor/evaluations/:ojtId/submit | MENTOR | collegeStatus=Submitted; if companyStatus also Submitted -> Ready; notify coordinator. |
| Ayesha | GET | /announcements | ALL | Filtered by audience and expiry. |
| Ayesha | POST | /announcements | COORDINATOR,ADMIN | audience All|Students|Companies|Mentors, expiresOn optional. |
| Ayesha | PUT | /announcements/:id | COORDINATOR,ADMIN | Edit. |
| Ayesha | DELETE | /announcements/:id | COORDINATOR,ADMIN | Delete. |

Total endpoints: 100
