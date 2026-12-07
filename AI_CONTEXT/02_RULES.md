# 02 RULES (the AI must follow these in every answer)

## NEVER DO (short)
1. Never commit `.env`, passwords, tokens, keys. Only `.env.example`. Never print the Mongo URI, passwords, tokens or request bodies in logs.
2. Never accept `role`, `studentId`, `companyId`, `userId`, `facultyId` from the request body to decide who the user is. Use `req.user`, `req.profileId`, `req.companyId` from `authenticate`.
3. Every route (except the public auth list) uses `authenticate`, then `authorize(ROLES.X)`, then an OWNERSHIP check in the service (a student reads only own records, a company only its own, a mentor only assigned students).
4. Never write role or status strings by hand. Import `ROLES` from `constants/roles.js` and statuses from `constants/statuses.js`. Values are Title Case exactly as in the database.
5. Never invent ids. Use `nextId("<collection>", session)`. Never `Date.now()` ids.
6. Business rules live in `services/`. Controllers only read the request, call a service and answer with `utils/response.js`.
7. Multi-document changes (register, accept offer, assign mentor, finalise result) run in a MongoDB transaction with `await` on every call and `{ session }` passed everywhere.
8. Validate every body, query and param with Joi (`middleware/validate.js`). Reject unknown fields.
9. Errors: throw `ApiError` (400 validation, 401 not logged in, 403 not allowed, 404 not found, 409 conflict). Never send `error.message` of a database error to the client.
10. totalMarks, hoursMarks, approved hours, seatsFilled, isLate are calculated by the SERVER, never typed by the client.
11. Marks limits: hours 20, performance 20, punctuality 10, weekly 15, final 20, viva 15. Reject outside the limits (also whole or half numbers only).
12. Files: allow-list type and size (utils: `middleware/upload.js`), random names, private folder, served only by GET /api/files/:folder/:name with ownership check.
13. Imports must match exact file name case (Linux is case-sensitive). Run `npm run build` (frontend) and start the server (backend) before every PR.
14. No mock data, no commented-out code, no `console.log` in committed code, no duplicate components.
15. Dates: date-only fields "YYYY-MM-DD" in IST (`utils/dates.js` todayIST). Never compare with local server time.
16. Never change files of another member's module. Shared files (middleware, models, constants, utils) only by Pull Request approved by Faiz.
17. Answers must be small: one file or one endpoint per answer, show only the changed files, complete code (no "...rest of code").
<!--CUT-->

## BUSINESS RULES (R1 to R20)
R1 One account per email (lowercase). Roll number unique.
R2 Public register: only Student and CompanyCoordinator.
R3 Student must be Verified and have a resume to apply.
R4 One application per student per opportunity (unique index).
R5 One active placement (Assigned or Ongoing) per student (partial unique index). Accepting an offer withdraws all other open applications and declines other pending offers, in one transaction.
R6 Offers expire after settings.offerValidityDays (7). Expired Selected -> Offer Declined (job).
R7 Only Approved companies can post; students see only Open opportunities, before lastDate, seats left, from Approved companies.
R8 seatsFilled can never exceed seats.
R9 Mentor limit (settings.mentorLimit = 10 active students) cannot be exceeded.
R10 Attendance: placement Ongoing, date = today (IST), one entry per date, only approved hours count, approved + pending hours never above requiredHours, hoursLogged 0-8 (settings.dailyMaxHours).
R11 Final report only when approved hours >= requiredHours.
R12 Every rejection or change request needs a reason/remark.
R13 Marks within limits. resultStatus Ready only when companyStatus and collegeStatus are both Submitted and approved hours >= requiredHours. Viva marks only after the final report is Approved.
R14 After Finalized nothing in the result changes except Admin override with reason (audit log).
R15 Certificate only when resultStatus Finalized, total >= passMark, placement Completed; issued by the Company Coordinator of that placement; one per placement.
R16 Users access only their own data. Role and ownership checked on every call.
R17 Dates stored UTC (timestamps) / IST date strings; displayed in IST.
R18 Uploads: resume PDF/DOCX <= 5 MB; report PDF/DOCX <= 10 MB; images JPG/PNG <= 2 MB; type checked on the server.
R19 Weekly diary due end of its week (Sunday 23:59 IST). Later = accepted but isLate = true.
R20 New ids only from counters. Multi-document changes in a transaction.

## STANDARDS
- Response format for every route: `{ success, data, message, code }` (use `ok()` / `created()`).
- File names: backend `camelCase.js` or `name.service.js`; React components `PascalCase.jsx`; folders lowercase.
- Frontend pages never call axios directly: only functions from `services/*.js`. One base URL (`VITE_API_URL`) in `services/api.js`.
- Every list page: loading, empty and error state. Responsive 360 / 768 / 1366 px.
- Git: branch `feature/<module>-<name>`, commit `type(module): message`, PR needs build/test pass + reviewer. Never push to main/dev directly.

## MISTAKES OF THE OLD PROJECT (do not repeat)
`.env` committed with DB password; weak JWT secret; register accepted role Administrator; most routes without login; role names inconsistent; folder/file case errors (Components vs components, .JSX) broke the Linux build;
middleware import/export mismatch; 500-line commented AppRoutes with duplicate routes outside ProtectedRoute; API url hardcoded in 43 places; password printed in logs; pages on mock data;
duplicate components; ids from Date.now(); no validation or enums; business rules missing (duplicate apply, two offers, hours above 120, marks above limit);
uploads public; docs contradicting each other.
