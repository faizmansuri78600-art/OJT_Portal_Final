# MODULE: Junaid - Auth, Notifications, Jobs, Files, Certificate PDF

Collections: users, students, companies, companycoordinators, notifications, applications, ojtopportunities, certificates

**Owner:** Junaid  |  **Endpoints to build:** 13  |  **Reviewer:** Faiz

## Endpoints (final, do not rename)

| Method | Path | Access | Rule |
|---|---|---|---|
| POST | /auth/register | PUBLIC | Student or CompanyCoordinator only. users + profile in ONE transaction. Send verification mail. |
| POST | /auth/login | PUBLIC | Rate limited. Generic error message. Returns token + {id,name,email,role}. |
| GET | /auth/verify-email/:token | PUBLIC | Activates account (PendingEmail -> Active). Token valid 24h. |
| POST | /auth/resend-verification | PUBLIC | Generic response. |
| POST | /auth/forgot-password | PUBLIC | Same message whether email exists or not. Link valid 30 min. |
| POST | /auth/reset-password | PUBLIC | One-time token. |
| GET | /auth/me | ALL | Current user + profile. |
| POST | /auth/change-password | ALL | Clears mustChangePassword. |
| POST | /auth/logout | ALL | Client clears token. |
| GET | /notifications | ALL | Own notifications only, newest first, paginated. |
| PATCH | /notifications/:id/read | ALL | Owner only. |
| PATCH | /notifications/read-all | ALL | Own only. |
| GET | /files/:folder/:name | ALL | Private file serving with ownership check (resumes, proofs, reports, certificates). |

## What to build and the rules
**Auth (finish first, Day 1-3):**
- Register: Joi validation, role whitelist (Student, CompanyCoordinator ONLY), unique email (lowercase) and unique rollNumber, password rule (8+ chars, letter + number), bcrypt cost 12 (`bcryptjs`), `nextId` for users/students/companies/companycoordinators. users + profile(s) in ONE transaction. Student: users PendingEmail + students Pending. Company: users PendingEmail + companies Pending (+ proof upload via `upload("proof")`) + companycoordinators.
- Email verification: random token, store only its hash (verifyTokenHash + expiry 24h), mail link to CLIENT_URL/verify-email/:token. Verify -> status Active, emailVerified true. Resend endpoint (generic response).
- Login (rate limited): generic message "Invalid email or password"; block PendingEmail ("verify your email") and Suspended; return `{ token, user: { id, name, email, role, mustChangePassword } }`; name comes from the profile.
- Forgot/reset password: same response whether the email exists; token hash + expiry 30 min, one-time. Change password: verify old, rules, clears mustChangePassword. `/auth/me`: user + profile. Logout: nothing server side.
- `utils/generateToken.js`, `utils/mailer.js` (nodemailer; if MAIL_* empty in development just log the mail text).

**Notifications:** list own (newest first, paginated), mark read, mark all read. `notify()` already exists in `services/notification.service.js`: extend it only without changing its signature. Everyone calls it.

**Jobs:** `offerExpiry.js` (Selected + offerExpiresOn < todayIST -> Offer Declined + notify company), `autoCloseOpportunities.js` (Open + lastDate passed OR seatsFilled >= seats -> Closed).

**Files:** GET /files/:folder/:name streams a private file only if the user owns it or is allowed (resume: student owner, applying companies, assigned mentor, coordinator, admin; proof/logo: company, coordinator, admin; reports: student owner, assigned mentor, coordinator, admin; certificates: see certificate rule).

**Certificate PDF:** `utils/certificatePdf.js` with pdfkit; used by Hafsa's issue endpoint. Signature must not change.

**Frontend (later):** public pages (Home, About, Contact), auth pages (Login, Register, Verify, Forgot/Reset, Change password), 403/404, shared Notifications component.

## Files you own
`backend/src/routes/auth`, `files`, `notifications.routes.js` (already created, replace `todo(...)`), plus new files you create:
`controllers/<area>.controller.js`, `services/<area>.service.js`, `validators/<area>.validator.js`, `tests/<area>.test.js`. Do not edit other members' files.

## Scenarios to cover
S01 S02 S03 S04 S05 S06 S16 S39 S48; TC-A01 to TC-A11

## Dependencies
You need Faizan's models/middleware (Day 1-2). Everyone needs your `notify()` (already available) and `sendMail`.

## Suggested order
Day 1-3 auth. Day 3-4 notifications + files. Day 5-6 jobs + certificate PDF. Day 7+ tests.

## Definition of done (per endpoint)
1 Joi validation. 2 authenticate + authorize + ownership. 3 rules in service, transaction where marked. 4 notify() where a status changes. 5 tests: 401, 403, foreign record, invalid body, success, each rule. 6 response shape `{ success, data, message, code }`. 7 no console.log, no secrets. 8 PR reviewed by another member.
