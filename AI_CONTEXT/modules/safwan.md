# MODULE: Safwan - Student A (profile, browse, apply, offer)

Collections: students, ojtopportunities, applications, assignedojts, companies, companycoordinators, faculties, attendances, settings, notifications

**Owner:** Safwan  |  **Endpoints to build:** 10  |  **Reviewer:** Faiz

## Endpoints (final, do not rename)

| Method | Path | Access | Rule |
|---|---|---|---|
| GET | /students/me | STUDENT | Own profile. |
| PUT | /students/me | STUDENT | Update own profile (not isVerified / verificationStatus). |
| POST | /students/me/resume | STUDENT | PDF/DOCX max 5 MB, stored privately. |
| GET | /opportunities | STUDENT,COMPANY,COORDINATOR,ADMIN | Student sees only Open + approved company + before lastDate + seats left. Filters + pagination. |
| GET | /opportunities/:id | STUDENT,COMPANY,COORDINATOR,ADMIN | Details. Company sees only own. |
| POST | /applications | STUDENT | Rules R3,R4,R5: verified, resume, no duplicate, no active placement, opportunity open, seats left. |
| GET | /applications/mine | STUDENT | Own applications with status. |
| PATCH | /applications/:id/withdraw | STUDENT | Only before Selected. |
| PATCH | /applications/:id/respond | STUDENT | accept|decline. Accept = TRANSACTION: Offer Accepted, other open applications Withdrawn, seatsFilled+1, notify. |
| GET | /ojt/mine | STUDENT | Own placement (company, supervisor, mentor, dates, hours progress). |

## What to build and the rules
- Student profile: GET own, PUT own (never accept isVerified/verificationStatus/verifiedByCoordinatorId from the client). Resume upload (`upload("resume")`, PDF/DOCX 5 MB) saves path in `resumeUrl`.
- Browse opportunities: students see ONLY status Open, company approvalStatus Approved, lastDate >= todayIST, seatsFilled < seats. Filters: keyword (text index), company, location, mode, duration, skills; pagination. Company/Coordinator/Admin can also call it (company only own).
- Apply (R3, R4, R5): student Verified, resumeUrl present, opportunity visible as above, no earlier application to the same opportunity, no active placement (Assigned/Ongoing). Set appliedOn = todayIST, status Applied; notify the company coordinators.
- Withdraw: only while status is Applied or Under Review (not Selected).
- Respond to offer (accept | decline): only when status Selected and offerExpiresOn >= todayIST. ACCEPT = transaction: application -> Offer Accepted; every other open application of the student (Applied, Under Review, Selected) -> Withdrawn (Selected ones -> Offer Declined); opportunity seatsFilled + 1 (guard: never above seats); notify Coordinator ("assign mentor") and company. DECLINE: Offer Declined, notify company.
- GET /ojt/mine: own placement with company name, supervisor, mentor (name, email), dates, requiredHours, approvedHours (sum of Approved attendance), status.
- Frontend (later): Dashboard, Profile, Browse, Opportunity details, My applications, My OJT.

## Files you own
`backend/src/routes/student.routes.js` (already created, replace `todo(...)`), plus new files you create:
`controllers/<area>.controller.js`, `services/<area>.service.js`, `validators/<area>.validator.js`, `tests/<area>.test.js`. Do not edit other members' files.

## Scenarios to cover
S10 S11 S12 S13 S14 S15 S38; TC-O05 to TC-O12, TC-D04

## Dependencies
Needs Faizan's foundation and Junaid's notify/upload. Hafsa sets Selected and offerExpiresOn; Noziya consumes your Offer Accepted applications.

## Suggested order
Day 3-4 profile + browse. Day 4-5 apply/withdraw. Day 5-6 respond-to-offer transaction + My OJT. Day 7+ cross tests with Hafsa.

## Definition of done (per endpoint)
1 Joi validation. 2 authenticate + authorize + ownership. 3 rules in service, transaction where marked. 4 notify() where a status changes. 5 tests: 401, 403, foreign record, invalid body, success, each rule. 6 response shape `{ success, data, message, code }`. 7 no console.log, no secrets. 8 PR reviewed by another member.
