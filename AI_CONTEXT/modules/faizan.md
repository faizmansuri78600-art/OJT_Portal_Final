# MODULE: Faizan - Foundation, Models, Admin

Collections: users, administrators, collegecoordinators, faculties, settings, auditlogs, counters, ojtopportunities, applications, assignedojts, evaluations, certificates

**Owner:** Faizan  |  **Endpoints to build:** 14  |  **Reviewer:** Faiz

## Endpoints (final, do not rename)

| Method | Path | Access | Rule |
|---|---|---|---|
| GET | /admin/dashboard | ADMIN | Counts for admin dashboard. |
| GET | /admin/users | ADMIN | Filters: role, status; pagination. |
| POST | /admin/users | ADMIN | Create Faculty / CollegeCoordinator / Administrator (user + profile, temp password, mustChangePassword). |
| PATCH | /admin/users/:id | ADMIN | Suspend / reactivate / soft-delete. Last admin and self cannot be suspended or deleted. |
| POST | /admin/users/:id/reset-password | ADMIN | Temp password + mustChangePassword. |
| GET | /admin/analytics | ADMIN | Totals + department-wise and company-wise charts data. |
| GET | /admin/reports | ADMIN | System-wide reports. |
| GET | /admin/export/:type | ADMIN | CSV export: users, applications, ojt, evaluations. |
| GET | /admin/settings | ADMIN | settings document _id=global. |
| PUT | /admin/settings | ADMIN | Affects NEW placements only. Writes audit log. |
| GET | /admin/audit-log | ADMIN | Append-only log. |
| POST | /admin/overrides/company/:id/reopen | ADMIN | Reason required. Audit log. |
| POST | /admin/overrides/evaluation/:ojtId/unlock | ADMIN | Reason required. Audit log. |
| PATCH | /certificates/:id/revoke | ADMIN | Reason required. status=Revoked. Audit log. |

## What to build and the rules
**Foundation (Day 1-2, everybody waits for this):**
- The starter already contains models, constants, middleware (authenticate, authorize, validate, errorHandler, rateLimit, upload), nextId, notify stub. REVIEW and fix them first: run `npm run dev` and `npm test`, connect to the test database, check models against 01_DATABASE.md field by field.
- Run `npm run db:indexes` (script exists) and apply the validators from the Atlas guide (Part 3.3) as `scripts/apply-validators.js`.
- Check that `authenticate` + `req.profile` work with real logins (Test@1234 users). Tell Faiz when the foundation is ready.
- Frontend (later): shared components in `components/common` with Junaid once the design system arrives.

**Admin APIs:**
- Users: list with filters role/status + pagination. Create Faculty/CollegeCoordinator/Administrator = `users` + profile document in ONE transaction, temporary password (bcrypt cost 12), mustChangePassword=true, email via `sendMail`. Suspend/reactivate/soft-delete: last active Administrator and self can never be suspended or deleted (S42).
- Settings: GET/PUT `settings` document `_id: "global"`; affects only NEW placements; every change writes an `auditlogs` entry (before/after/reason).
- Analytics/reports/export: aggregation queries (totals, department-wise, company-wise, placement-to-application ratio); CSV export of users, applications, ojt, evaluations.
- Overrides (reason required, audit log): re-open a Rejected company (-> Pending), unlock a Finalized evaluation (resultStatus back to Ready), revoke a certificate (status Revoked + revokedReason).

## Files you own
`backend/src/routes/admin.routes.js` (already created, replace `todo(...)`), plus new files you create:
`controllers/<area>.controller.js`, `services/<area>.service.js`, `validators/<area>.validator.js`, `tests/<area>.test.js`. Do not edit other members' files.

## Scenarios to cover
S35, S41, S42, S02 (role whitelist is Junaid's but you review), audit-log checks

## Dependencies
Everyone depends on your models/middleware. You depend on Junaid for `sendMail`.

## Suggested order
Day 1-2 foundation + models review + indexes/validators. Day 3-6 Admin APIs. Day 7+ cross-module tests.

## Definition of done (per endpoint)
1 Joi validation. 2 authenticate + authorize + ownership. 3 rules in service, transaction where marked. 4 notify() where a status changes. 5 tests: 401, 403, foreign record, invalid body, success, each rule. 6 response shape `{ success, data, message, code }`. 7 no console.log, no secrets. 8 PR reviewed by another member.
