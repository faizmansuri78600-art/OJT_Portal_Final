# 07 HELPERS ALREADY IN THE CODE (use them, do not rewrite them)

All in `backend/src/`. Import with relative paths.

- `models` (index.js): `const { User, Student, Company, CompanyCoordinator, Faculty, CollegeCoordinator, Administrator, OJTOpportunity, Application, AssignedOJT, Attendance, WeeklyReport, FinalReport, Evaluation, Certificate, Announcement, Notification, Counter, Setting, AuditLog } = require("../models")`
- `constants/roles.js`: `ROLES` (STUDENT, COMPANY, MENTOR, COORDINATOR, ADMIN) = exact `users.role` values.
- `constants/statuses.js`: `USER, STUDENT, COMPANY, OPP, APP, OJT, ATT, APPROVAL, DIARY, REPORT, EVAL, RESULT, CERT, AUDIENCE, ACTIVE_OJT`.
- `middleware/authenticate.js`: `authenticate` sets `req.user {id, role, email}`, `req.profile`, `req.profileId` (S1001, F001, CC01, CG01, A001), and `req.companyId` for CompanyCoordinator. Rejects non-Active users and users with mustChangePassword (except /auth/change-password, /auth/me, /auth/logout).
- `middleware/authorize.js`: `authorize(ROLES.STUDENT, ...)`.
- `middleware/validate.js`: `validate(joiSchema, "body"|"query"|"params")`.
- `middleware/upload.js`: `upload("resume"|"report"|"proof"|"logo"|"diary").single("file")` -> `req.file.path`.
- `middleware/rateLimit.js`: `authLimiter` for login / forgot-password / resend.
- `middleware/errorHandler.js`: `notFound`, `errorHandler` (already mounted in app.js).
- `utils/ApiError.js`: `throw ApiError.badRequest("msg")`, `.unauthorized()`, `.forbidden()`, `.notFound()`, `.conflict()`.
- `utils/response.js`: `ok(res, data, message)`, `created(res, data, message)`.
- `utils/asyncHandler.js`: `asyncHandler(async (req, res) => { ... })` for controllers.
- `utils/nextId.js`: `await nextId("students", session)` -> next id from counters.
- `utils/dates.js`: `todayIST()`, `isValidDateString(s)`, `addDays(dateStr, n)`.
- `utils/generateToken.js`, `utils/mailer.js` (`sendMail`), `utils/certificatePdf.js` (`generateCertificatePdf`) - Junaid completes these.
- `services/notification.service.js`: `await notify(userId, { type, message, link }, session)` - call it inside the service that changes a status.

Controller pattern:
```js
const asyncHandler = require("../utils/asyncHandler");
const { ok } = require("../utils/response");
const service = require("../services/student.service");
exports.getMe = asyncHandler(async (req, res) => ok(res, await service.getMe(req.profileId)));
```
Transaction pattern:
```js
const mongoose = require("mongoose");
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => { /* every call gets { session } */ });
} finally { session.endSession(); }
```
