# Frontend task card: Noziya

> Paste this file TOGETHER WITH: (1) the GitHub zip of the repo, (2) `design-system/COLOR_PALETTE.md`, (3) `design-system/DESIGN_SYSTEM.md`, (4) `design-system/reference/homepage-mockup.jpg`, (5) `docs/frontend/00_COMMON_READ_FIRST.md`. Then say: 'Context loaded? Start with page 1.'

**Role:** Team member. Owns the Coordinator module: 8 pages + the News and Events route (1 line, uses Ayesha's component).  
**Reviewer:** Faiz  
**Pages:** 9  
**Priority note:** Order: Students, Companies, MentorAssignment, Tracking, Dashboard, Announcements, Reports, Notifications, News.

## 0. THE DATA RULE (most important)

Every piece of data on screen must come from MongoDB through the backend API, using the service functions of `src/services/`. Never write static or sample data in a page. Never invent a field name: use the names in the 'Data contract' of each page. If a field you need is missing in the real JSON, tell Faiz / the backend owner; do not hard-code it. Prove it with the 5 checks at the end of every page (change a value in Atlas, reload, the page must change).

Backend status legend: WIRED = route works and the JSON shape was read from the backend code. CODE = backend code exists but the route is not connected in this zip yet. NONE = backend not built yet (use the Blueprint contract and confirm in Postman). Ids: some endpoints return `id`, others `_id`: always use `idOf(row)`; lists may be `{items,page,limit,total}` or a plain array: use `asItems(data)` (both in `utils/data.js`).

## 1. Pages summary

| # | Page | Route | Backend status |
|---|---|---|---|
| 1 | `pages/coordinator/Dashboard.jsx` | `/coordinator/dashboard` | CODE |
| 2 | `pages/coordinator/Students.jsx` | `/coordinator/students` | CODE |
| 3 | `pages/coordinator/Companies.jsx` | `/coordinator/companies` | CODE |
| 4 | `pages/coordinator/MentorAssignment.jsx` | `/coordinator/mentors` | CODE |
| 5 | `pages/coordinator/Tracking.jsx` | `/coordinator/tracking` | CODE |
| 6 | `pages/coordinator/Announcements.jsx` | `/coordinator/announcements` | WIRED |
| 7 | `pages/coordinator/News.jsx` | `/coordinator/news` | no API |
| 8 | `pages/coordinator/Reports.jsx` | `/coordinator/reports` | CODE |
| 9 | `pages/coordinator/Notifications.jsx` | `/coordinator/notifications` | no API |

## 2. Shared files you own or build

- none

## 3. Service files you use (every function already exists)

- `services/coordinatorService.js`
- `services/announcementService.js (use; Ayesha owns the backend)`

## 4. WHERE TO START

1. Pull dev with the foundation. Log in as khan.coordinator@aisc.edu (Test@1234, test database).
2. The route /coordinator/news and the menu item already exist and the page file already renders NewsEventsManager. You only test it once Ayesha finishes the component.

## 5. Pages (build in this order)

### 1. Coordinator Dashboard (`pages/coordinator/Dashboard.jsx`)
- Route: `/coordinator/dashboard` | Scenarios / tests: step 19
- Layout (top to bottom): PageHeader | StatCards | quick-link cards
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - StatCards: pending students, pending companies, pending assignments, results ready. Cards with quick links to each queue.
- DATA CONTRACT (where every value comes from):
  - `coordinatorService.getCoordinatorDashboard()` -> { pending: { students, companies, mentorAssignments, resultsReady? ... }, totals... }. Read the real JSON; keys seen in code: pending.students, pending.companies, pending.mentorAssignments and counts of verified students, approved companies, Assigned / Ongoing / Completed placements, Ready / Finalized results.
- Components: StatCard, Card, DataState
- Service functions: `getCoordinatorDashboard`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Each pending card links to its queue page.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 2. Students (`pages/coordinator/Students.jsx`)
- Route: `/coordinator/students` | Scenarios / tests: S10, step 3
- Layout (top to bottom): PageHeader | Tabs (Pending, Verified, Rejected) | DataTable | Pagination
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Tabs by verification status (Pending, Verified, Rejected). DataTable: name, roll number, department, resume link, StatusBadge. Actions: Verify, Reject (reason required).
- DATA CONTRACT (where every value comes from):
  - `coordinatorService.listStudents({verificationStatus,page,limit})` -> items { id, userId, name, email, accountStatus, rollNumber, department, year, cgpa, phone, skills, hasResume, verificationStatus, isVerified, rejectReason, verifiedByCoordinatorId }.
  - Columns: name, rollNumber, department, year, `hasResume` (Yes/No), StatusBadge(verificationStatus).
- Actions (what each button calls):
  - Verify -> `decideStudent(id,{action:'Verify'})`; Reject -> needReason -> `{action:'Reject', reason}`; response { id, name, verificationStatus, isVerified, rejectReason }.
- Components: Tabs, DataTable, ConfirmDialog, StatusBadge, Pagination
- Service functions: `listStudents`, `decideStudent`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Action values are 'Verify' and 'Reject' (capital letters).
- The AI must NOT:
  - Values 'Verify' / 'Reject' are capitalised.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 3. Companies (`pages/coordinator/Companies.jsx`)
- Route: `/coordinator/companies` | Scenarios / tests: S44, TC-C02 to TC-C05, step 5
- Layout (top to bottom): PageHeader | Tabs by approvalStatus | DataTable | Pagination
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Tabs by approval status. DataTable with proof document link. Actions: Approve, Reject (reason), Suspend (reason). 409 'already processed' shows a toast and reloads the list.
- DATA CONTRACT (where every value comes from):
  - `listCompanies({approvalStatus,page,limit})` -> items { id, companyName, city, state, website, description, approvalStatus, isVerified, rejectReason, approvedOn, verifiedByCoordinatorId, proofLink, logoLink, contacts }.
  - Proof: `proofLink` through `openByApiPath`. Contacts: `contacts` array (name, email).
- Actions (what each button calls):
  - Approve -> `decideCompany(id,{decision:'Approve'})`; Reject / Suspend -> needReason -> `{decision, reason}`. 409 'already processed' -> toast + reload.
- Components: Tabs, DataTable, ConfirmDialog, StatusBadge
- Service functions: `listCompanies`, `decideCompany`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - decision values: 'Approve', 'Reject', 'Suspend'.
- The AI must NOT:
  - decision values: 'Approve' | 'Reject' | 'Suspend'.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 4. Mentor Assignment (`pages/coordinator/MentorAssignment.jsx`)
- Route: `/coordinator/mentors` | Scenarios / tests: S21, S22, TC-J01, TC-J02, step 10
- Layout (top to bottom): PageHeader | Card pending assignments | Card mentors with load | Modal
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Left: Offer Accepted applications without placement. Right: mentors with current load (X / limit). Assign opens Modal: choose mentor (full mentors disabled, API 409 message shown). Reassign needs a reason.
- DATA CONTRACT (where every value comes from):
  - Pending: `listPendingAssignments()` -> items { applicationId, student, company, opportunity, appliedOn, reviewedOn }. Mentors: `listMentors()` -> { id, name, email, department, designation, activeLoad, mentorLimit, availableSlots, canAssign }.
  - Assign modal: Select mentor (options with `canAssign === false` disabled, label 'name (activeLoad / mentorLimit)').
- Actions (what each button calls):
  - Assign -> `assignMentor({applicationId, facultyId})` -> response { id, applicationId, studentId, companyId, facultyId, requiredHours, status:'Assigned' }; 409 mentor full shown. Reassign -> `reassignMentor(ojtId,{facultyId,reason})`.
- Components: DataTable, Modal, Select, ProgressBar, ConfirmDialog
- Service functions: `listPendingAssignments`, `listMentors`, `assignMentor`, `reassignMentor`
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

### 5. OJT Tracking (`pages/coordinator/Tracking.jsx`)
- Route: `/coordinator/tracking` | Scenarios / tests: S32, S33, S36, S37, TC-E05 to TC-E08, step 20
- Layout (top to bottom): PageHeader | Tabs (Placements, Termination requests, Results) | FilterBar | DataTable | Modals
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Tabs: Placements, Termination requests, Results. Placements table with filters (department, company, mentor, status) and actions Extend end date, Terminate (reason), Cancel. Results table (Ready / Finalized) with Finalise button (ConfirmDialog): shows company, college and total marks first.
- DATA CONTRACT (where every value comes from):
  - Placements: `listTracking({department,companyId,facultyId,status,page,limit})` -> items { id, status, student, company, mentor, startDate, endDate, requiredHours, approvedHours, lastDiary, terminateReason, terminationRequestStatus }.
  - Requests: `listTerminationRequests()` -> items { ojtId, placementStatus, requestStatus, reason, requestedOn, student, company, mentor, startDate, endDate, requiredHours, approvedHours }.
  - Results: `listResults({resultStatus})` -> items { ojtId, evaluationId, resultStatus, companyStatus, collegeStatus, placementStatus, student, company, mentor, requiredHours, approvedHours, companyMarks{hours,performance,punctuality,subtotal}, collegeMarks{weeklyReports,finalReport,viva,subtotal}, totalMarks, passMark, passed, evaluatedOn, finalizedOn }.
- Actions (what each button calls):
  - Extend -> `updatePlacement(id,{action:'extend', endDate})`; Terminate -> needReason -> `{action:'terminate', reason}`; Cancel -> `{action:'cancel'}`; Finalise (only `resultStatus === 'Ready'`) -> ConfirmDialog showing both subtotals and `totalMarks` vs `passMark` -> `finalizeResult(ojtId)`.
- Components: Tabs, FilterBar, DataTable, Modal, ConfirmDialog, StatusBadge
- Service functions: `listTracking`, `updatePlacement`, `listTerminationRequests`, `listResults`, `finalizeResult`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not calculate totalMarks or `passed`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 6. Announcements (`pages/coordinator/Announcements.jsx`)
- Route: `/coordinator/announcements` | Scenarios / tests: step 23
- Layout (top to bottom): PageHeader (Create) | DataTable | Modal form
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - DataTable of announcements (title, audience, expires, published). Create/Edit Modal: title, message, audience (All, Students, Companies, Mentors), optional expiry date. Delete with ConfirmDialog.
- DATA CONTRACT (where every value comes from):
  - `announcementService.listAnnouncements()` -> plain ARRAY of docs { _id, title, message, audience, publishedBy..., publishedOn, expiresOn }.
- Actions (what each button calls):
  - Create -> `createAnnouncement({title,message,audience,expiresOn})`; edit -> `updateAnnouncement(id,body)`; delete -> `deleteAnnouncement(id)` -> response { _id }.
- Components: DataTable, Modal, Input, Select, Textarea, ConfirmDialog
- Service functions: `listAnnouncements`, `createAnnouncement`, `updateAnnouncement`, `deleteAnnouncement`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Portal announcements are NOT website news (decision W2).
- The AI must NOT:
  - audience values: All | Students | Companies | Mentors. `expiresOn` YYYY-MM-DD, not in the past.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 7. News and Events (coordinator) (`pages/coordinator/News.jsx`)
- Route: `/coordinator/news` | Scenarios / tests: S54, step 24, TC-W05
- Layout (top to bottom): <NewsEventsManager role={ROLES.COORDINATOR} />
- Backend status: **no API**
- What it must show and do:
  - ONE line of real code: render <NewsEventsManager role={ROLES.COORDINATOR} /> from components/website/NewsEventsManager.jsx (Ayesha builds it). The menu item and route are already in the foundation. Test with Ayesha: coordinator publishes, admin sees it.
- DATA CONTRACT (where every value comes from):
  - no API data on this page
- Components: NewsEventsManager (Ayesha)
- Service functions: none
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - The coordinator gets 403 on every other website route: make sure no link to them is shown.
- The AI must NOT:
  - The page file is already complete: do not add logic.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 8. Reports (`pages/coordinator/Reports.jsx`)
- Route: `/coordinator/reports` | Scenarios / tests: step 23
- Layout (top to bottom): PageHeader | FilterBar | DataTable | export buttons
- Backend status: **CODE** - Backend code exists but the route is not connected in this zip yet (shape read from code)
- What it must show and do:
  - Filters (department, company, mentor, status, from, to). Result DataTable. Buttons Export CSV and Export PDF (params.format, Blob + saveBlob).
- DATA CONTRACT (where every value comes from):
  - `getCoordinatorReports(params)` -> rows { ojtId, studentId, studentName, rollNumber, department, companyId, companyName, facultyId, mentorName, status, startDate, endDate, requiredHours, approvedHours, resultStatus, totalMarks, result, certificateId }.
- Actions (what each button calls):
  - Export -> `exportCoordinatorReport({...params, format:'csv'|'pdf'})` -> Blob -> `saveBlob(blob, 'report.csv')`.
- Components: FilterBar, DataTable, Button
- Service functions: `getCoordinatorReports`, `exportCoordinatorReport`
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

### 9. Notifications (`pages/coordinator/Notifications.jsx`)
- Route: `/coordinator/notifications` | Scenarios / tests: step 2 to 20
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
  - Only render `NotificationList`.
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

- 9 pages done in light and dark; verify, approve, assign mentor, finalise flows work.
- Cross-test with Hafsa (assign mentor, confirm joining, finalise, issue certificate) and Ayesha (news).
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
