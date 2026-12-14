# Frontend task card: Hafsa

> Paste this file TOGETHER WITH: (1) the GitHub zip of the repo, (2) `design-system/COLOR_PALETTE.md`, (3) `design-system/DESIGN_SYSTEM.md`, (4) `design-system/reference/homepage-mockup.jpg`, (5) `docs/frontend/00_COMMON_READ_FIRST.md`. Then say: 'Context loaded? Start with page 1.'

**Role:** Team member. Owns the whole Company module: 14 pages. Most work in the team: Faizan and Junaid help with shared components when they finish early.  
**Reviewer:** Faiz  
**Pages:** 14  
**Priority note:** Order: ApprovalPending + CompanyGate, CompanyProfile, PostOpportunity, EditOpportunity, ManageOpportunities, Applications, ApplicantDetail, SelectedStudents, AttendanceApproval, Evaluation, Certificates, Dashboard, Notifications, Settings.

## 0. THE DATA RULE (most important)

Every piece of data on screen must come from MongoDB through the backend API, using the service functions of `src/services/`. Never write static or sample data in a page. Never invent a field name: use the names in the 'Data contract' of each page. If a field you need is missing in the real JSON, tell Faiz / the backend owner; do not hard-code it. Prove it with the 5 checks at the end of every page (change a value in Atlas, reload, the page must change).

Backend status legend: WIRED = route works and the JSON shape was read from the backend code. CODE = backend code exists but the route is not connected in this zip yet. NONE = backend not built yet (use the Blueprint contract and confirm in Postman). Ids: some endpoints return `id`, others `_id`: always use `idOf(row)`; lists may be `{items,page,limit,total}` or a plain array: use `asItems(data)` (both in `utils/data.js`).

## 1. Pages summary

| # | Page | Route | Backend status |
|---|---|---|---|
| 1 | `pages/company/ApprovalPending.jsx` | `/company/pending` | CODE |
| 2 | `pages/company/Dashboard.jsx` | `/company/dashboard` | CODE |
| 3 | `pages/company/CompanyProfile.jsx` | `/company/profile` | CODE |
| 4 | `pages/company/ManageOpportunities.jsx` | `/company/opportunities` | CODE |
| 5 | `pages/company/PostOpportunity.jsx` | `/company/opportunities/new` | CODE |
| 6 | `pages/company/EditOpportunity.jsx` | `/company/opportunities/:id/edit` | CODE |
| 7 | `pages/company/Applications.jsx` | `/company/applications` | CODE |
| 8 | `pages/company/ApplicantDetail.jsx` | `/company/applications/:id` | CODE |
| 9 | `pages/company/SelectedStudents.jsx` | `/company/students` | CODE |
| 10 | `pages/company/AttendanceApproval.jsx` | `/company/attendance` | CODE |
| 11 | `pages/company/Evaluation.jsx` | `/company/evaluation` | CODE |
| 12 | `pages/company/Certificates.jsx` | `/company/certificates` | NONE |
| 13 | `pages/company/Notifications.jsx` | `/company/notifications` | no API |
| 14 | `pages/company/Settings.jsx` | `/company/settings` | NONE |

## 2. Shared files you own or build

- components/company/CompanyGate.jsx (approval gate)
- components/company/OpportunityForm.jsx (shared by Post and Edit)

## 3. Service files you use (every function already exists)

- `services/companyService.js`

## 4. WHERE TO START

1. Pull dev with the foundation. Log in as a test company (rao@infotech.com, Test@1234, test database).
2. Also needed in your pages: studentService.getOpportunity, studentActivityService.downloadCertificate, fileService.openPrivateFile.

## 5. Pages (build in this order)

### 1. Approval Pending (`pages/company/ApprovalPending.jsx`)
- Route: `/company/pending` | Scenarios / tests: S07, S08, TC-C01, TC-C03
- Layout (top to bottom): Centered Card (icon, title, text, StatusBadge) | action button
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Shown when approvalStatus is Pending or Rejected (read it from getMyCompany). Pending: hourglass EmptyState-style card 'Your company is waiting for approval'. Rejected: reason + 'Edit details and resubmit' button to the profile.
  - Gate: build components/company/CompanyGate.jsx used by CompanyLayout routes. Not Approved -> only this page opens (every other company route redirects here).
- DATA CONTRACT (where every value comes from):
  - `companyService.getMyCompany()` -> company doc: `approvalStatus` (Pending | Approved | Rejected | Suspended), `rejectReason`, `companyName` (companies collection). Confirm the exact JSON in Postman.
  - Pending -> 'Your company is waiting for approval'. Rejected -> show `rejectReason` + button 'Edit details' to Company Profile (status goes back to Pending after resubmit). Suspended -> 'Your company is suspended' (ongoing OJTs continue).
- Components: Card, StatusBadge, Button
- Service functions: `getMyCompany`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - The server also returns 403 for writes of a not-approved company (S07).
- The AI must NOT:
  - `CompanyGate` must call `getMyCompany()` once and cache it in context; do not call it on every route change.
  - Gate rule: approvalStatus !== 'Approved' -> redirect every company route (except this page) to `/company/pending`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 2. Company Dashboard (`pages/company/Dashboard.jsx`)
- Route: `/company/dashboard` | Scenarios / tests: S09
- Layout (top to bottom): PageHeader | 4 StatCards | 2 cards (applicants by status, today's pending attendance)
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - StatCards: applicants, pending attendance entries, ongoing students, open opportunities. Cards: latest applications, pending attendance shortcut.
- DATA CONTRACT (where every value comes from):
  - `companyService.getCompanyDashboard()` -> { company{id,name,approvalStatus}, applicants, applicantsByStatus{...}, opportunitiesByStatus{...}, placementsByStatus{...}, ongoingStudents, pendingAttendance, certificatesToIssue }.
  - StatCards: applicants (`applicants`), ongoing students (`ongoingStudents`), pending attendance (`pendingAttendance`), certificates to issue (`certificatesToIssue`). Breakdown cards: loop over the keys of `applicantsByStatus` and show StatusBadge + count.
- Components: StatCard, Card, DataState
- Service functions: `getCompanyDashboard`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not hard-code the status names list: loop over the object keys returned.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 3. Company Profile (`pages/company/CompanyProfile.jsx`)
- Route: `/company/profile` | Scenarios / tests: S08
- Layout (top to bottom): PageHeader | Card form | Card logo | Card proof (read only)
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Form: company name, street, city, state, zip, website, description. Logo upload (JPG/PNG max 2 MB, field `logo`). Proof document is read-only after approval. Status badge on top.
- DATA CONTRACT (where every value comes from):
  - `companyService.getMyCompany()` -> companies fields: `companyName, street, city, state, zipCode, website, description, logoUrl, proofUrl, approvalStatus, rejectReason` + coordinator info.
  - Save -> `updateMyCompany(formData)`: `FormData` with the text fields and optional `logo` file (JPG/PNG <= 2 MB). Proof file is shown through `openByApiPath(proofUrl)`.
- Actions (what each button calls):
  - After saving a Rejected company the status becomes Pending: refresh the gate context and go to `/company/pending`.
- Components: Input, Textarea, Button, StatusBadge, Card
- Service functions: `getMyCompany`, `updateMyCompany`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- The AI must NOT:
  - Do not send `approvalStatus`, `isVerified` or `verifiedByCoordinatorId`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 4. Manage Opportunities (`pages/company/ManageOpportunities.jsx`)
- Route: `/company/opportunities` | Scenarios / tests: S17 to S19, TC-O01 to TC-O04
- Layout (top to bottom): PageHeader (Post opportunity) | Tabs Draft/Open/Closed | DataTable | Pagination
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Tabs Draft / Open / Closed. DataTable: title, seats (filled / total), last date, applicants, StatusBadge. Actions: Edit, Publish (Draft), Close. Header action 'Post opportunity'.
  - No delete button when applications exist (S18); only Close.
- DATA CONTRACT (where every value comes from):
  - `companyService.listMyOpportunities({status,page,limit})` -> `{items,...}`; item = opportunity (ojtopportunities): `_id, title, status, seats, seatsFilled, lastDate, postedOn` + applicant count.
  - Columns: title, seats `seatsFilled / seats`, lastDate, applicants, StatusBadge(status), actions.
- Actions (what each button calls):
  - Edit -> `buildPath(PATHS.COMPANY.EDIT_OPPORTUNITY,{id})`. Publish (Draft only) -> `publishOpportunity(id)`. Close (Open only) -> ConfirmDialog -> `closeOpportunity(id)`.
  - No delete button anywhere (rule S18).
- Components: Tabs, DataTable, StatusBadge, ConfirmDialog, Pagination
- Service functions: `listMyOpportunities`, `publishOpportunity`, `closeOpportunity`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not show Publish for non-Draft or Close for non-Open rows.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 5. Post Opportunity (`pages/company/PostOpportunity.jsx`)
- Route: `/company/opportunities/new` | Scenarios / tests: S07, step 6
- Layout (top to bottom): PageHeader | Card form (2 columns) | footer buttons
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Form: title, description, skills (tags), mode, location, duration, paid or unpaid, seats (>=1), last date (not in the past). Buttons Save as Draft and Publish (status Open). Not approved company: the API returns 403, show message.
- DATA CONTRACT (where every value comes from):
  - Fields (ojtopportunities): `title, description, skillsRequired, mode (onsite|remote|hybrid), location, duration, isPaid, seats (>=1), lastDate (YYYY-MM-DD, today or later), status ('Draft'|'Open')`. Check the validator `validators/opportunity.validator.js` for exact names (skills as comma string or array).
- Actions (what each button calls):
  - 'Save as Draft' -> `createOpportunity({...,status:'Draft'})`; 'Publish' -> `createOpportunity({...,status:'Open'})`. 403 for a not-approved company: show the message. Success -> go to Manage Opportunities.
- Components: Input, Select, Textarea, Button
- Service functions: `createOpportunity`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - Share one OpportunityForm component with EditOpportunity.
- The AI must NOT:
  - Share ONE `OpportunityForm` with the Edit page.
  - Date inputs: `min={todayIST()}`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 6. Edit Opportunity (`pages/company/EditOpportunity.jsx`)
- Route: `/company/opportunities/:id/edit` | Scenarios / tests: S17
- Layout (top to bottom): Same form as Post, pre-filled
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Same form with loaded values. Seats cannot go below seats filled (show hint and API message).
- DATA CONTRACT (where every value comes from):
  - Load the opportunity from `listMyOpportunities` (find by `_id`) or the API detail if available; prefill the form. `seats` minimum = `seatsFilled` (show hint).
- Actions (what each button calls):
  - Save -> `updateOpportunity(id, body)`; API 400 'seats below filled' is shown under the seats field.
- Components: OpportunityForm (shared with Post)
- Service functions: `getOpportunity`, `updateOpportunity`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- The AI must NOT:
  - Do not allow status editing here (use Publish / Close actions).
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 7. Applications (`pages/company/Applications.jsx`)
- Route: `/company/applications` | Scenarios / tests: S20, TC-O11, TC-O12
- Layout (top to bottom): PageHeader | FilterBar (opportunity, status) | DataTable | Pagination
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - FilterBar: opportunity Select, status Select. DataTable: student, opportunity, applied on, StatusBadge, 'View'. Pagination.
- DATA CONTRACT (where every value comes from):
  - `companyService.listApplications({opportunityId,status,page,limit})` -> `{items,page,limit,total}`; item = application doc + `student{_id,name,rollNumber,department,year,cgpa}` + `opportunity{_id,title,seats,seatsFilled,status}`; application fields: `_id, status, appliedOn, reviewedOn, coverNote, offerExpiresOn, rejectReason`.
  - Columns: student name + roll number, department, opportunity title, appliedOn, StatusBadge(status), 'View'. Opportunity filter options come from `listMyOpportunities({limit:100})`.
- Components: FilterBar, DataTable, StatusBadge, Pagination
- Service functions: `listApplications`, `listMyOpportunities`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not call per-row APIs inside the table (N+1): the list already contains `student` and `opportunity`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 8. Applicant Detail (`pages/company/ApplicantDetail.jsx`)
- Route: `/company/applications/:id` | Scenarios / tests: S20, step 8
- Layout (top to bottom): PageHeader (back) | Card student | Card application | status actions
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Student profile card (name, department, year, CGPA, skills), cover note, resume button (fileService.openPrivateFile). Status actions: Under Review, Select, Reject. Reject needs a reason (ConfirmDialog needReason). Select blocked with API message when seats are full.
- DATA CONTRACT (where every value comes from):
  - `companyService.getApplication(id)` -> application + `student{name,rollNumber,department,year,cgpa,phone,skills,resumeUrl}` + `opportunity{title,seats,seatsFilled,status,lastDate}`. `resumeUrl` -> `openByApiPath`.
- Actions (what each button calls):
  - Under Review -> `changeApplicationStatus(id,{status:'Under Review'})`; Select -> `{status:'Selected'}` (API 409 when seats full; success sets offerExpiresOn); Reject -> ConfirmDialog needReason -> `{status:'Rejected', reason}`. Show only the transitions the current status allows (Applied -> Under Review -> Selected | Rejected).
- Components: Card, StatusBadge, ConfirmDialog, Button
- Service functions: `getApplication`, `changeApplicationStatus`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Reject without a reason must not reach the API.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 9. Selected Students (`pages/company/SelectedStudents.jsx`)
- Route: `/company/students` | Scenarios / tests: S23, S33, TC-J03
- Layout (top to bottom): PageHeader | Tabs (Assigned, Ongoing, Completed, Terminated) | DataTable | Modals
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - DataTable of placements: student, opportunity, mentor, status, dates. Actions per row: Confirm Joining (Modal: start date, end date, supervisor Select from listColleagues; disabled until a mentor is assigned) and Request Termination (reason).
- DATA CONTRACT (where every value comes from):
  - `companyService.listPlacements({status,page,limit})` -> `{items,...}`; item = assignedojts doc + `approvedHours` + `student{name,rollNumber,department}` + `mentor{name}` + `supervisor{name}`; fields `_id, status, startDate, endDate, requiredHours, facultyId`.
  - Confirm Joining modal: startDate, endDate (end after start), supervisor Select from `listColleagues()` ([{id,name,designation,email}]), default = yourself. Disabled until `facultyId` (mentor) exists.
- Actions (what each button calls):
  - Confirm -> `confirmJoining(id,{startDate,endDate,supervisorId})`; Request termination -> ConfirmDialog needReason -> `requestTermination(id,{reason})`.
- Components: DataTable, Modal, Select, ConfirmDialog, StatusBadge
- Service functions: `listPlacements`, `listColleagues`, `confirmJoining`, `requestTermination`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Supervisor must be a colleague of the same company: use only the `listColleagues` list.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 10. Attendance Approval (`pages/company/AttendanceApproval.jsx`)
- Route: `/company/attendance` | Scenarios / tests: S28, TC-J08
- Layout (top to bottom): PageHeader | FilterBar (student) | grouped list or DataTable with checkboxes | bulk bar
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Pending entries grouped by student and date. Checkbox selection for bulk Approve. Reject needs reason. 'Add missed entry' Modal (student, date, status, hours, remark).
- DATA CONTRACT (where every value comes from):
  - `companyService.listPendingAttendance(params)` -> entries (attendances): `_id, assignedOjtId, date, status, hoursLogged, taskNote, approvalStatus` grouped by student/date. Exact grouping JSON: confirm in Postman (Sameer's endpoint).
- Actions (what each button calls):
  - Approve one or many -> `reviewAttendance(id,{action:'approve'})`; Reject -> needReason -> `{action:'reject', reason}`; Add missed entry -> `addMissedAttendance(body)`.
- Components: DataTable, Modal, ConfirmDialog, Button
- Service functions: `listPendingAttendance`, `reviewAttendance`, `addMissedAttendance`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Sameer owns the backend of these 3 endpoints: confirm the body in his PR.
- The AI must NOT:
  - Bulk approve = loop over the selected ids with Promise.allSettled and report failures; do not invent a bulk endpoint.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 11. Evaluation (`pages/company/Evaluation.jsx`)
- Route: `/company/evaluation` | Scenarios / tests: S34, TC-E01, TC-E03
- Layout (top to bottom): PageHeader | placements DataTable (left) | evaluation form (right, `?ojtId=`)
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Left: list of students (placements). Right (or ?ojtId=AJxxx): form Performance (0-20), Punctuality (0-10) step 0.5, Hours (read-only, computed). Save draft, Submit (ConfirmDialog). Read-only after submit.
- DATA CONTRACT (where every value comes from):
  - List: `listPlacements({status:'Ongoing'})`. Form: `getCompanyEvaluation(ojtId)` -> { evaluation{performanceMarks,punctualityMarks,hoursMarks,companyStatus,...}, placementStatus, approvedHours, requiredHours, hoursMarks, canEvaluate }.
  - Inputs: performanceMarks 0-20, punctualityMarks 0-10 (step 0.5). Read-only: `hoursMarks` (server computed), approved / required hours. Disable everything when `canEvaluate` is false (show why) or `evaluation.companyStatus === 'Submitted'`.
- Actions (what each button calls):
  - Save draft -> `saveCompanyEvaluation(ojtId,{performanceMarks,punctualityMarks})`; Submit -> ConfirmDialog -> `submitCompanyEvaluation(ojtId)`.
- Components: DataTable, Input, Button, ConfirmDialog, StatusBadge
- Service functions: `listPlacements`, `getCompanyEvaluation`, `saveCompanyEvaluation`, `submitCompanyEvaluation`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Use the query string ?ojtId= to choose the placement.
- The AI must NOT:
  - Never compute `hoursMarks` or totals in the browser.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 12. Certificates (`pages/company/Certificates.jsx`)
- Route: `/company/certificates` | Scenarios / tests: S37, S49, TC-E10, TC-E11
- Layout (top to bottom): PageHeader | DataTable of Completed placements
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Table of Completed placements with result status. 'Issue Certificate' enabled only when the result is Finalized and total >= pass mark; otherwise show the reason. After issue show Download.
- DATA CONTRACT (where every value comes from):
  - `listPlacements({status:'Completed'})`; per row show student, total marks / result status if present in the item. If the list item lacks `resultStatus`, `totalMarks`, `certificateId`, ask Hafsa/Noziya to include them (same owner for company backend); do NOT call an extra endpoint per row.
  - Issue button -> enabled only when result Finalized and total >= pass mark (server enforces; show its 4xx message).
- Actions (what each button calls):
  - Issue -> ConfirmDialog -> `issueCertificate(ojtId)` -> reload. Download -> `downloadCertificate(certificateId)` -> `saveBlob`.
- Components: DataTable, Button, StatusBadge, ConfirmDialog
- Service functions: `listPlacements`, `issueCertificate`, `downloadCertificate`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 13. Notifications (`pages/company/Notifications.jsx`)
- Route: `/company/notifications` | Scenarios / tests: step 4 to 21
- Layout (top to bottom): PageHeader | <NotificationList />
- Backend status: **no API**
- What it must show and do:
  - Use the shared <NotificationList />.
- DATA CONTRACT (where every value comes from):
  - no API data on this page
- Components: NotificationList
- Service functions: none
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - No custom list. Only render `NotificationList`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 14. Settings (`pages/company/Settings.jsx`)
- Route: `/company/settings` | Scenarios / tests: S39
- Layout (top to bottom): PageHeader | Card Account | Card Appearance | Card Security
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Same layout as student Settings: Account (read-only), Appearance (theme), Security (change password).
- DATA CONTRACT (where every value comes from):
  - Account card: `authService.me()` -> user + profile (email, role, name). Appearance: buttons Light / Dark using `useTheme().setTheme`. Security: old/new/confirm password -> `authService.changePassword({oldPassword,newPassword})`.
- Components: Card, Input, Button, useTheme
- Service functions: `changePassword`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - Copy the structure of student/Settings so both look identical.
- The AI must NOT:
  - Copy the structure of `student/Settings` exactly (same cards, same order).
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

## 6. WHERE TO FINISH

- 14 pages done in light and dark; not-approved company can open ONLY /company/pending.
- Cross-test with Safwan (apply, select, accept) and Noziya (confirm joining, finalise, issue certificate).
- Every page passes its 5 proof checks; one small PR per page group with 2 screenshots (light, dark); Faiz reviews.

## 7. Messages for your AI

**First message:**
```
Context loaded? Reply with a 5-line summary of my task card. Then give me page 1 only: complete code for every file I must change (no 'rest of the code'), using ONLY components/common, the semantic Tailwind classes and the service functions named in my task card. All data must come from the API (MongoDB): no static data. End with a 5-line self-check against DESIGN_SYSTEM.md and the page's DATA CONTRACT.
```

**If the AI wrote static data or invented a field:**
```
You used static/sample data or a field that is not in the DATA CONTRACT. Rewrite the page so every value comes from the service function response named in the contract (use idOf, asItems, useFetch, DataState). Remove all mock data. Show loading, empty and error states.
```
