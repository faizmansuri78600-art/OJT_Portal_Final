# MODULE: Hafsa - Company

Collections: companies, companycoordinators, ojtopportunities, applications, students, assignedojts, evaluations, certificates, attendances, settings, notifications

**Owner:** Hafsa  |  **Endpoints to build:** 19  |  **Reviewer:** Faiz

## Endpoints (final, do not rename)

| Method | Path | Access | Rule |
|---|---|---|---|
| GET | /company/dashboard | COMPANY | Counts: applicants, pending attendance, ongoing students. |
| GET | /companies/me | COMPANY | Own company + coordinator. |
| PUT | /companies/me | COMPANY | Update profile, logo, proof. |
| GET | /companies/me/coordinators | COMPANY | Colleagues who can be chosen as supervisor. |
| GET | /company/opportunities | COMPANY | Own opportunities with applicant counts. |
| POST | /opportunities | COMPANY | Only approved company (403 otherwise). Draft or Open. |
| PUT | /opportunities/:id | COMPANY | Own only. Seats cannot go below seatsFilled. |
| PATCH | /opportunities/:id/publish | COMPANY | Draft -> Open. |
| PATCH | /opportunities/:id/close | COMPANY | Stops new applications only. No delete if applications exist. |
| GET | /company/applications | COMPANY | Own opportunities only; filters. |
| GET | /company/applications/:id | COMPANY | Applicant detail + resume link. |
| PATCH | /company/applications/:id/status | COMPANY | Under Review -> Selected | Rejected (reason). Selected blocked if seats full; sets offerExpiresOn. |
| GET | /company/ojt | COMPANY | Own placements (Assigned/Ongoing/Completed...). |
| PATCH | /company/ojt/:id/confirm-joining | COMPANY | Needs mentor assigned. startDate, endDate, supervisorId of SAME company. Assigned -> Ongoing. |
| POST | /company/ojt/:id/request-termination | COMPANY | Reason required. Coordinator decides. |
| GET | /company/evaluations/:ojtId | COMPANY | Own evaluation draft/submitted. |
| PUT | /company/evaluations/:ojtId | COMPANY | Performance 0-20, Punctuality 0-10. hoursMarks computed by server. |
| POST | /company/evaluations/:ojtId/submit | COMPANY | companyStatus=Submitted; if collegeStatus also Submitted -> resultStatus Ready; notify coordinator. |
| POST | /company/certificates/:ojtId/issue | COMPANY | Only if resultStatus=Finalized and totalMarks >= passMark and OJT Completed. Generates PDF (Junaid's util). |

## What to build and the rules
- All company data is scoped by `req.companyId` (never from the client). A company that is not Approved gets 403 on every write.
- Company profile GET/PUT (logo via `upload("logo")`, proof via `upload("proof")`); list colleagues (companycoordinators of the same company) for supervisor choice.
- Opportunities: create (Draft or Open; postedOn = todayIST; seats >= 1; lastDate valid), update (seats cannot go below seatsFilled), publish (Draft -> Open), close (stops NEW applications only), list own with applicant counts. Never hard-delete when applications exist.
- Applications: list own opportunities' applications with filters; detail (student profile + resume link); change status: Applied -> Under Review -> Selected | Rejected (reason). Selected: blocked if seatsFilled >= seats; set reviewedOn, offerExpiresOn = today + settings.offerValidityDays; notify student. Rejected: reason, notify.
- Placements: list own; confirm joining (placement Assigned, mentor already assigned, startDate/endDate valid, supervisorId must be a companycoordinator of the SAME company, default = req.profileId) -> Ongoing, notify student. Request termination (reason) -> create a request the Coordinator sees (store `terminationRequest` on the placement or a notification to coordinators).
- Evaluation (company part): performanceMarks 0-20, punctualityMarks 0-10; hoursMarks computed = min(20, round(20 x approvedHours / requiredHours)); available when approved hours >= requiredHours or endDate passed; PUT = Draft, submit = companyStatus Submitted, companySubmittedOn = now, evaluatedByCoordinatorId = req.profileId; if collegeStatus is also Submitted -> resultStatus Ready and notify coordinators. Read-only after Submitted.
- Issue certificate (R15): only if evaluation resultStatus Finalized, totalMarks >= settings.passMark, placement Completed, and the placement belongs to the company; id = nextId("certificates"), verifyCode random (AISC-XXXXXX), issueDate = todayIST, PDF via Junaid's `generateCertificatePdf`, issuedByCoordinatorId = req.profileId; notify student. One per placement (unique).
- Frontend (later): the 14 company pages.

## Files you own
`backend/src/routes/company.routes.js` (already created, replace `todo(...)`), plus new files you create:
`controllers/<area>.controller.js`, `services/<area>.service.js`, `validators/<area>.validator.js`, `tests/<area>.test.js`. Do not edit other members' files.

## Scenarios to cover
S07 S08 S09 S17 S18 S19 S20 S23 S33 S34 S37 S49; TC-C01 to TC-C03, TC-O01 to TC-O04, TC-E10, TC-E11

## Dependencies
Needs Faizan foundation, Junaid notify + certificate PDF. Safwan consumes your Selected status; Noziya creates the placement you confirm.

## Suggested order
Day 3-4 profile + opportunities. Day 4-5 applications + selection. Day 5-6 confirm joining + evaluation. Day 6-7 certificate issue. Day 8+ cross tests with Safwan and Noziya.

## Definition of done (per endpoint)
1 Joi validation. 2 authenticate + authorize + ownership. 3 rules in service, transaction where marked. 4 notify() where a status changes. 5 tests: 401, 403, foreign record, invalid body, success, each rule. 6 response shape `{ success, data, message, code }`. 7 no console.log, no secrets. 8 PR reviewed by another member.
