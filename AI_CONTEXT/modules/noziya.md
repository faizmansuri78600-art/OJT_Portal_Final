# MODULE: Noziya - College Coordinator

Collections: students, companies, companycoordinators, faculties, applications, ojtopportunities, assignedojts, evaluations, announcements, settings, notifications, attendances

**Owner:** Noziya  |  **Endpoints to build:** 15  |  **Reviewer:** Faiz

## Endpoints (final, do not rename)

| Method | Path | Access | Rule |
|---|---|---|---|
| GET | /coordinator/dashboard | COORDINATOR | Pending counts and quick stats. |
| GET | /coordinator/students | COORDINATOR | Filter by verificationStatus. |
| PATCH | /coordinator/students/:id/verify | COORDINATOR | Verify | Reject (reason). Keep isVerified in sync. |
| GET | /coordinator/companies | COORDINATOR | Filter by approvalStatus; includes proof link. |
| PATCH | /coordinator/companies/:id/decision | COORDINATOR | Approve | Reject (reason) | Suspend. Idempotent: second call = 'already processed'. |
| GET | /coordinator/pending-assignments | COORDINATOR | Applications in status Offer Accepted with no placement yet. |
| GET | /coordinator/mentors | COORDINATOR | Mentors with current active load. |
| POST | /coordinator/mentor-assignments | COORDINATOR | TRANSACTION: check mentorLimit, create assignedojts (Assigned) with studentId, companyId, requiredHours, notify. |
| PATCH | /coordinator/mentor-assignments/:ojtId | COORDINATOR | Reassign with reason; push old mentor into mentorHistory. |
| GET | /coordinator/ojt | COORDINATOR | Tracking list with filters (department, company, mentor, status). |
| PATCH | /coordinator/ojt/:id | COORDINATOR | extend endDate | terminate (reason) | cancel (before start). |
| GET | /coordinator/termination-requests | COORDINATOR | Requests from companies. |
| GET | /coordinator/results | COORDINATOR | Evaluations with resultStatus Ready / Finalized. |
| POST | /coordinator/results/:ojtId/finalize | COORDINATOR | TRANSACTION: only if Ready; totalMarks = sum (server); resultStatus Finalized; OJT Completed; notify. |
| GET | /coordinator/reports | COORDINATOR | Consolidated reports + CSV/PDF export. |

## What to build and the rules
- Students: list (filter verificationStatus); verify -> verificationStatus Verified, isVerified true, verifiedByCoordinatorId = req.profileId; reject needs reason (isVerified false). Notify student.
- Companies: list (filter approvalStatus, proof link); decision Approve (approvalStatus Approved, isVerified true, approvedOn now, verifiedByCoordinatorId) | Reject (reason) | Suspend. Idempotent: if already processed return 409 "already processed" (S44). Notify company coordinator.
- Pending assignments: applications with status Offer Accepted and no assignedojts yet. Mentors list with current active load (Assigned + Ongoing count per facultyId).
- Assign mentor (TRANSACTION): application must be Offer Accepted and have no placement; mentor load < settings.mentorLimit (else 409); create assignedojts via nextId("assignedojts"): applicationId, studentId, companyId (from opportunity), facultyId, assignedByCoordinatorId = req.profileId, requiredHours = settings.requiredHours, status Assigned; notify student, mentor, company. Reassign: reason required, push old facultyId into mentorHistory {facultyId, from, to, reason}, check load, notify.
- Tracking list with filters (department, company, mentor, status). Update placement: extend endDate; terminate (reason; status Terminated, no certificate); cancel (only before start; status Cancelled). Termination requests list.
- Results: list evaluations with resultStatus Ready/Finalized. FINALIZE (TRANSACTION): only if resultStatus Ready; totalMarks = sum of the six marks (server); evaluatedOn = todayIST; resultStatus Finalized; finalizedByCoordinatorId = req.profileId, finalizedOn now; placement -> Completed; notify student, mentor, company coordinator (to issue the certificate). Nothing editable afterwards (R14).
- Reports: consolidated by department/company/mentor/status/date range, CSV/PDF export.
- Frontend (later): the 8 coordinator pages.

## Files you own
`backend/src/routes/coordinator.routes.js` (already created, replace `todo(...)`), plus new files you create:
`controllers/<area>.controller.js`, `services/<area>.service.js`, `validators/<area>.validator.js`, `tests/<area>.test.js`. Do not edit other members' files.

## Scenarios to cover
S21 S22 S32 S33 S36 S37 S44; TC-C02 to TC-C04, TC-J01, TC-J02, TC-E05 to TC-E08

## Dependencies
Needs Safwan's Offer Accepted applications and Faizan's models. Hafsa/Ayesha submit the evaluation parts you finalise.

## Suggested order
Day 3-4 verify/approve. Day 4-6 assign mentor (transaction) + tracking. Day 6-7 finalize (transaction) + reports. Day 8+ cross tests.

## Definition of done (per endpoint)
1 Joi validation. 2 authenticate + authorize + ownership. 3 rules in service, transaction where marked. 4 notify() where a status changes. 5 tests: 401, 403, foreign record, invalid body, success, each rule. 6 response shape `{ success, data, message, code }`. 7 no console.log, no secrets. 8 PR reviewed by another member.
