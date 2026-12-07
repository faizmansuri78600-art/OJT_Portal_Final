# MODULE: Ayesha - Faculty Mentor and Announcements

Collections: faculties, assignedojts, students, companies, weeklyreports, finalreports, evaluations, announcements, notifications, attendances, settings

**Owner:** Ayesha  |  **Endpoints to build:** 14  |  **Reviewer:** Faiz

## Endpoints (final, do not rename)

| Method | Path | Access | Rule |
|---|---|---|---|
| GET | /mentor/dashboard | MENTOR | Assigned count, pending diaries, pending reports. |
| GET | /mentor/students | MENTOR | Only currently assigned students (Assigned/Ongoing). |
| GET | /mentor/students/:ojtId | MENTOR | Student detail: company, supervisor, hours, diary status. |
| GET | /mentor/diary | MENTOR | Submitted diaries of assigned students; late flag. |
| PATCH | /mentor/diary/:id/review | MENTOR | Approve | Changes Requested (remark mandatory). |
| GET | /mentor/reports | MENTOR | Final reports of assigned students. |
| PATCH | /mentor/reports/:id/review | MENTOR | Approve | Changes Requested (remark mandatory). |
| GET | /mentor/evaluations/:ojtId | MENTOR | Own college evaluation. |
| PUT | /mentor/evaluations/:ojtId | MENTOR | Weekly 0-15, Final 0-20, Viva 0-15. Viva only after final report Approved. |
| POST | /mentor/evaluations/:ojtId/submit | MENTOR | collegeStatus=Submitted; if companyStatus also Submitted -> Ready; notify coordinator. |
| GET | /announcements | ALL | Filtered by audience and expiry. |
| POST | /announcements | COORDINATOR,ADMIN | audience All|Students|Companies|Mentors, expiresOn optional. |
| PUT | /announcements/:id | COORDINATOR,ADMIN | Edit. |
| DELETE | /announcements/:id | COORDINATOR,ADMIN | Delete. |

## What to build and the rules
- Every mentor call is scoped to placements where `facultyId = req.profileId` and status in (Assigned, Ongoing, Completed for history). A mentor never sees another mentor's students (S22).
- Dashboard: assigned count, pending diaries (Submitted), pending final reports, upcoming vivas.
- Students list and detail (company, supervisor, dates, approved hours, diary status, attendance summary).
- Diary review: list Submitted diaries (late flag); PATCH review: Approved or Changes Requested (facultyRemarks mandatory for changes, R12); notify student.
- Final report review: Approved or Changes Requested (remark mandatory); notify student.
- College evaluation: weeklyReportMarks 0-15, finalReportMarks 0-20, vivaMarks 0-15. Viva marks only after the final report is Approved (R13). PUT = Draft; submit = collegeStatus Submitted, collegeSubmittedOn = now, evaluatedByFacultyId = req.profileId; if companyStatus is also Submitted -> resultStatus Ready and notify coordinators. Read-only after Submitted. Create the evaluation document with nextId("evaluations") if it does not exist yet (the company may create it first: use findOneAndUpdate with upsert on assignedOjtId carefully).
- Announcements: GET filtered by audience and expiry for the caller's role; POST/PUT/DELETE only CollegeCoordinator and Administrator (publishedByCoordinatorId = req.profileId for coordinators). nextId("announcements").
- Frontend (later): the 7 mentor pages.

## Files you own
`backend/src/routes/announcements`, `mentor.routes.js` (already created, replace `todo(...)`), plus new files you create:
`controllers/<area>.controller.js`, `services/<area>.service.js`, `validators/<area>.validator.js`, `tests/<area>.test.js`. Do not edit other members' files.

## Scenarios to cover
S22 S29 S30 S34 S35; TC-J02, TC-J10, TC-J11, TC-E01, TC-E02, TC-E04

## Dependencies
Needs Faizan's foundation, Sameer's diary/final report documents (use WR/FR test data meanwhile), Noziya's placements.

## Suggested order
Day 3-4 students + dashboard. Day 4-5 diary + report review. Day 5-6 evaluation. Day 6-7 announcements. Day 8+ cross tests.

## Definition of done (per endpoint)
1 Joi validation. 2 authenticate + authorize + ownership. 3 rules in service, transaction where marked. 4 notify() where a status changes. 5 tests: 401, 403, foreign record, invalid body, success, each rule. 6 response shape `{ success, data, message, code }`. 7 no console.log, no secrets. 8 PR reviewed by another member.
