# MODULE: Sameer - Student B (attendance, diary, reports) and company attendance approval

Collections: assignedojts, attendances, weeklyreports, finalreports, certificates, applications, ojtopportunities, settings, notifications, companycoordinators, evaluations

**Owner:** Sameer  |  **Endpoints to build:** 15  |  **Reviewer:** Faiz

## Endpoints (final, do not rename)

| Method | Path | Access | Rule |
|---|---|---|---|
| GET | /students/me/dashboard | STUDENT | Stats: hours progress, pending diary, notifications count. |
| POST | /attendance | STUDENT | R10: OJT Ongoing, today (IST) only, one per date, approved+pending <= requiredHours. |
| PUT | /attendance/:id | STUDENT | Edit own entry while Pending, or correct a Rejected one. |
| GET | /attendance/mine | STUDENT | History + summary (approved hours). |
| GET | /diary/mine | STUDENT | Own weekly reports. |
| POST | /diary | STUDENT | Create draft for a week (weekNumber from startDate). |
| PUT | /diary/:id | STUDENT | Editable only in Draft or Changes Requested. |
| POST | /diary/:id/submit | STUDENT | Submitted; isLate if after Sunday 23:59 IST; notify mentor. |
| POST | /reports/final | STUDENT | R11: only when approved hours >= requiredHours. PDF/DOCX max 10 MB. |
| GET | /reports/mine | STUDENT | Final report + status + remarks. |
| GET | /certificates/mine | STUDENT | Own certificates. |
| GET | /certificates/:id/download | STUDENT,COMPANY,MENTOR,COORDINATOR,ADMIN | Ownership check (student of placement, issuing company coordinator, assigned mentor, coordinator, admin). |
| GET | /company/attendance | COMPANY | Pending entries for own company placements, grouped by student/date. |
| PATCH | /company/attendance/:id | COMPANY | approve|reject (reason required). Own company only. |
| POST | /company/attendance | COMPANY | Add missed entry for a student (addedByCompany=true, remark). |

## What to build and the rules
- Student dashboard stats: approved hours / requiredHours, pending diary count, unread notifications.
- Attendance (R10): placement must be Ongoing and belong to the student; date = todayIST only; one entry per (placement, date); status Present | Half Day | Absent; hoursLogged 0-dailyMaxHours (Half Day <= 4, Absent = 0); approved + pending hours + new entry must not exceed requiredHours. approvalStatus starts Pending. PUT only while Pending or after Rejected (resubmit -> Pending, clear rejectReason).
- Company side: list Pending entries of placements of the company of `req.companyId` (grouped by student/date); approve (set approvedByCoordinatorId = req.profileId) or reject (reason required); add a missed entry for a student (addedByCompany = true, taskNote, remark). Company can only touch its own placements.
- Weekly diary: weekNumber computed from startDate; unique (placement, weekNumber); create Draft, edit only in Draft or Changes Requested, submit -> Submitted, submittedOn = todayIST, isLate when submitted after Sunday 23:59 IST of that week; notify the mentor (facultyId's userId).
- Final report (R11): only when approved hours >= requiredHours; upload (`upload("report")`) -> finalreports (unique per placement), status Submitted; re-upload allowed only after Changes Requested; notify mentor.
- Certificates: list own; download streams the PDF only for the allowed users (student of the placement, issuing company coordinator, assigned mentor, coordinator, admin).
- Frontend (later): Attendance, Weekly Diary (list + entry form), Reports, Certificates, Notifications, Settings pages of the Student module.

## Files you own
`backend/src/routes/student-activity.routes.js` (already created, replace `todo(...)`), plus new files you create:
`controllers/<area>.controller.js`, `services/<area>.service.js`, `validators/<area>.validator.js`, `tests/<area>.test.js`. Do not edit other members' files.

## Scenarios to cover
S24 S25 S26 S27 S28 S29 S31 S38; TC-J04 to TC-J12

## Dependencies
Needs Noziya's assignedojts documents (Ongoing) and Hafsa's confirm-joining; use test data AJ003, AJ004, AJ006 meanwhile.

## Suggested order
Day 3-4 attendance (student). Day 4-5 company approval. Day 5-6 diary + final report + certificates. Day 7+ cross tests with Vajeda-style flows (Hafsa).

## Definition of done (per endpoint)
1 Joi validation. 2 authenticate + authorize + ownership. 3 rules in service, transaction where marked. 4 notify() where a status changes. 5 tests: 401, 403, foreign record, invalid body, success, each rule. 6 response shape `{ success, data, message, code }`. 7 no console.log, no secrets. 8 PR reviewed by another member.
