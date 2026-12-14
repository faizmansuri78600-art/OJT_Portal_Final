# Frontend task card: Ayesha

> Paste this file TOGETHER WITH: (1) the GitHub zip of the repo, (2) `design-system/COLOR_PALETTE.md`, (3) `design-system/DESIGN_SYSTEM.md`, (4) `design-system/reference/homepage-mockup.jpg`, (5) `docs/frontend/00_COMMON_READ_FIRST.md`. Then say: 'Context loaded? Start with page 1.'

**Role:** Team member. Owns the Mentor module (7 pages), the shared NewsEventsManager component and two website admin pages (News and Events page, FAQs).  
**Reviewer:** Faiz  
**Pages:** 9  
**Priority note:** Order: NewsEventsManager, Dashboard, AssignedStudents, StudentDetail, DiaryReview, ReportReview, Evaluation, Notifications, Faqs.

## 0. THE DATA RULE (most important)

Every piece of data on screen must come from MongoDB through the backend API, using the service functions of `src/services/`. Never write static or sample data in a page. Never invent a field name: use the names in the 'Data contract' of each page. If a field you need is missing in the real JSON, tell Faiz / the backend owner; do not hard-code it. Prove it with the 5 checks at the end of every page (change a value in Atlas, reload, the page must change).

Backend status legend: WIRED = route works and the JSON shape was read from the backend code. CODE = backend code exists but the route is not connected in this zip yet. NONE = backend not built yet (use the Blueprint contract and confirm in Postman). Ids: some endpoints return `id`, others `_id`: always use `idOf(row)`; lists may be `{items,page,limit,total}` or a plain array: use `asItems(data)` (both in `utils/data.js`).

## 1. Pages summary

| # | Page | Route | Backend status |
|---|---|---|---|
| 1 | `pages/mentor/Dashboard.jsx` | `/mentor/dashboard` | WIRED |
| 2 | `pages/mentor/AssignedStudents.jsx` | `/mentor/students` | WIRED |
| 3 | `pages/mentor/StudentDetail.jsx` | `/mentor/students/:id` | WIRED |
| 4 | `pages/mentor/DiaryReview.jsx` | `/mentor/diary` | WIRED |
| 5 | `pages/mentor/ReportReview.jsx` | `/mentor/reports` | WIRED |
| 6 | `pages/mentor/Evaluation.jsx` | `/mentor/evaluation` | WIRED |
| 7 | `pages/mentor/Notifications.jsx` | `/mentor/notifications` | no API |
| 8 | `pages/admin/website/NewsEvents.jsx` | `/admin/website/news` | CODE2 |
| 9 | `pages/admin/website/Faqs.jsx` | `/admin/website/faqs` | CODE2 |

## 2. Shared files you own or build

- components/website/NewsEventsManager.jsx (used by Admin and Coordinator pages)

## 3. Service files you use (every function already exists)

- `services/mentorService.js`
- `services/announcementService.js (backend owner)`
- `services/websiteService.js (news N1-N5, FAQs W8-W12)`

## 4. WHERE TO START

1. Pull dev with the foundation. Log in as sharma.faculty@aisc.edu (Test@1234, test database).
2. Build NewsEventsManager EARLY (Must): Noziya's page depends on it.

## 5. Pages (build in this order)

### 1. Mentor Dashboard (`pages/mentor/Dashboard.jsx`)
- Route: `/mentor/dashboard` | Scenarios / tests: S22
- Layout (top to bottom): PageHeader | 4 StatCards | Card pending diaries | Card announcements
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - StatCards: assigned students, pending diaries, pending final reports, upcoming vivas. Cards: pending diary list (late flag), latest announcements.
- DATA CONTRACT (where every value comes from):
  - `mentorService.getMentorDashboard()` -> { assignedStudents, pendingDiaries, pendingReports, upcomingVivas, notifications }. Map to 4 StatCards. `notifications` is an unread count.
  - Pending diary list: first 5 of `listSubmittedDiaries()`. Announcements: `listAnnouncements()` (plain array).
- Components: StatCard, Card, DataState, StatusBadge
- Service functions: `getMentorDashboard`, `listAnnouncements`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not add numbers the API does not return.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 2. Assigned Students (`pages/mentor/AssignedStudents.jsx`)
- Route: `/mentor/students` | Scenarios / tests: S22, TC-J02
- Layout (top to bottom): PageHeader | FilterBar (search) | DataTable | Pagination
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - DataTable: student, company, supervisor, hours progress (ProgressBar small), diary status, StatusBadge. Row opens the detail page.
- DATA CONTRACT (where every value comes from):
  - `mentorService.listAssignedStudents()` -> rows { ojtId, studentId, name, rollNumber, department, companyName, status, startDate, endDate, approvedHours, requiredHours } (may be a plain array or {items}: use `asItems`).
  - Columns: name + rollNumber, department, companyName, hours (ProgressBar `approvedHours / requiredHours`), StatusBadge(status), 'View' -> `buildPath(PATHS.MENTOR.STUDENT_DETAIL,{id: row.ojtId})`.
- Components: DataTable, ProgressBar, StatusBadge
- Service functions: `listAssignedStudents`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Search is client-side on the returned rows only (list is small).
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 3. Student Detail (`pages/mentor/StudentDetail.jsx`)
- Route: `/mentor/students/:id` | Scenarios / tests: S22
- Layout (top to bottom): PageHeader (back) | Card summary | Card hours + attendance | Card diaries | Card final report
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - The :id is the placement id (ojtId, for example AJ001). Cards: company and supervisor, dates, hours ring, attendance summary, diary list with status, final report status, button to Evaluation.
- DATA CONTRACT (where every value comes from):
  - `mentorService.getAssignedStudent(ojtId)` -> { ojtId, status, startDate, endDate, student, companyName, supervisor, hours{approved,required}, attendance{present,halfDay,absent,pendingApproval}, diaries }. Print exactly these; log the real JSON once in Postman to see nested shapes of `student`, `supervisor`, `diaries`.
- Actions (what each button calls):
  - Button 'Evaluate' -> `${PATHS.MENTOR.EVALUATION}?ojtId=${ojtId}`.
- Components: Card, ProgressRing, Timeline, StatusBadge
- Service functions: `getAssignedStudent`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - The :id in the URL is the placement id (ojtId such as AJ001), not the student id.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 4. Diary Review (`pages/mentor/DiaryReview.jsx`)
- Route: `/mentor/diary` | Scenarios / tests: S29, S30, TC-J10, TC-J11
- Layout (top to bottom): PageHeader | Tabs (Submitted, All) | DataTable | Modal
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - DataTable of Submitted diaries with Late badge. Row opens a Modal with the full diary text (plain text). Buttons: Approve and Request Changes (remark REQUIRED, shows error under the field).
- DATA CONTRACT (where every value comes from):
  - `mentorService.listSubmittedDiaries(params)` -> rows = weeklyreports doc + `isLate` + `studentName` + `rollNumber`; doc fields `_id, assignedOjtId, weekNumber, taskAssigned, workCompleted, learnings, challenges, attachmentUrl, status, submittedOn, facultyRemarks`.
  - Columns: studentName, rollNumber, week `weekNumber`, submittedOn, Late badge when `isLate`, StatusBadge(status). Modal body shows taskAssigned, workCompleted, learnings, challenges as plain text (`PlainTextView`).
- Actions (what each button calls):
  - Approve -> `reviewDiary(id,{status:'Approved'})`; Request changes -> Textarea 'Remark' (required) -> `reviewDiary(id,{status:'Changes Requested', facultyRemarks})`.
- Components: DataTable, Modal, Textarea, ConfirmDialog, StatusBadge
- Service functions: `listSubmittedDiaries`, `reviewDiary`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Status values are exactly 'Approved' and 'Changes Requested'.
  - Show the remark error before calling the API when empty.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 5. Report Review (`pages/mentor/ReportReview.jsx`)
- Route: `/mentor/reports` | Scenarios / tests: S31, TC-E02
- Layout (top to bottom): PageHeader | DataTable | Modal
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - DataTable of final reports. Open file with fileService.openPrivateFile. Approve or Request Changes (remark required).
- DATA CONTRACT (where every value comes from):
  - `mentorService.listFinalReports()` -> rows = finalreports doc + `studentName` + `rollNumber`; fields `_id, assignedOjtId, fileUrl, submittedOn, status, facultyRemarks`. Open file with `openByApiPath(fileUrl)` (path form `/files/reports/...`; if `fileUrl` is a different form use `splitFilePath`).
- Actions (what each button calls):
  - Approve / Request changes -> `reviewFinalReport(id,{status,facultyRemarks})` (remark required for changes).
- Components: DataTable, Modal, Textarea, StatusBadge
- Service functions: `listFinalReports`, `reviewFinalReport`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Viva marks are on the Evaluation page, not here.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 6. Evaluation (`pages/mentor/Evaluation.jsx`)
- Route: `/mentor/evaluation` | Scenarios / tests: S34, S35, TC-E01, TC-E02, TC-E04
- Layout (top to bottom): PageHeader | students DataTable | evaluation Card form (`?ojtId=`)
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - Student list + form (use ?ojtId=AJxxx): Weekly Reports /15, Final Report /20, Viva /15 (whole numbers). Viva input disabled until the final report is Approved. Save draft, Submit (ConfirmDialog). Read-only after submit.
- DATA CONTRACT (where every value comes from):
  - List from `listAssignedStudents()`. Form `mentorService.getCollegeEvaluation(ojtId)` -> evaluation doc (evaluations): `weeklyReportMarks, finalReportMarks, vivaMarks, collegeStatus` + `finalReportStatus` (the final report status). If none saved yet the API returns an empty default.
  - Inputs: weeklyReportMarks 0-15, finalReportMarks 0-20, vivaMarks 0-15 (whole numbers). Viva input disabled unless `finalReportStatus === 'Approved'` (API 409 REPORT_NOT_APPROVED otherwise). Read-only when `collegeStatus === 'Submitted'`.
- Actions (what each button calls):
  - Save draft -> `saveCollegeEvaluation(ojtId,{weeklyReportMarks,finalReportMarks,vivaMarks})`; Submit -> ConfirmDialog -> `submitCollegeEvaluation(ojtId)`; 409 LOCKED / 400 MARKS_MISSING messages shown.
- Components: DataTable, Input, Button, ConfirmDialog, StatusBadge
- Service functions: `listAssignedStudents`, `getCollegeEvaluation`, `saveCollegeEvaluation`, `submitCollegeEvaluation`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Never compute totalMarks (server does).
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 7. Notifications (`pages/mentor/Notifications.jsx`)
- Route: `/mentor/notifications` | Scenarios / tests: step 14, 16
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

### 8. News and Events (admin) (`pages/admin/website/NewsEvents.jsx`)
- Route: `/admin/website/news` | Scenarios / tests: S54, S62, S64, TC-W05, TC-W13, TC-W15
- Layout (top to bottom): <NewsEventsManager role={ROLES.ADMIN} />
- Backend status: **CODE2** - Backend service exists, route file missing (check Postman when connected)
- What it must show and do:
  - Renders the SHARED component <NewsEventsManager role={ROLES.ADMIN} /> that you build in components/website/NewsEventsManager.jsx. Noziya's /coordinator/news renders the same component with role=COORDINATOR. Do NOT build a second news screen.
  - Component: tabs by status (Draft, Published, Archived), category Select, DataTable with Expired badge (expired = Published and expiresOn before today). Create/Edit Modal: title (150), summary (300), body (10 000), category (News/Event/Notice), event date (required for Event), cover image (MediaPicker), expiry date (not before today).
  - Actions: Publish, Archive, Delete (Draft only; Published gives 409 'Archive first').
- DATA CONTRACT (where every value comes from):
  - Component data from `websiteService.listNews({status,category,page,limit})` (newsitems): `id, title, summary, body, category, eventDate, coverMediaId, status, publishedOn, expiresOn, createdByUserId, createdByRole, expired (computed by server)`. Confirm JSON in Postman (services exist in the repo: `website-news.service.js`).
- Actions (what each button calls):
  - Create `createNews`, edit `updateNews`, publish/archive `changeNewsStatus(id,{action})`, delete Draft `deleteNews`. Same component for Coordinator.
- Components: Tabs, DataTable, Modal, Input, Select, Textarea, MediaPicker, ConfirmDialog, StatusBadge
- Service functions: `listNews`, `createNews`, `updateNews`, `changeNewsStatus`, `deleteNews`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Props contract: { role }. Both roles see ALL news items (two coordinators exist).
  - Priority: Must.
- The AI must NOT:
  - Do not copy the component for the coordinator.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 9. FAQs (admin) (`pages/admin/website/Faqs.jsx`)
- Route: `/admin/website/faqs` | Scenarios / tests: S64, TC-W15
- Layout (top to bottom): PageHeader | Tabs | DataTable | Modal form
- Backend status: **CODE2** - Backend service exists, route file missing (check Postman when connected)
- What it must show and do:
  - Tabs by status + category Select. DataTable. Create/Edit Modal: question, answer (max 2000), category (General/Student/Company), display order. Publish, Archive, Delete (Draft only).
- DATA CONTRACT (where every value comes from):
  - `websiteService.listFaqs({status,category})` (faqs): `id, question, answer, category (General|Student|Company), displayOrder, status, publishedOn`. Confirm JSON in Postman.
- Actions (what each button calls):
  - Create `createFaq`, edit `updateFaq`, publish/archive `changeFaqStatus`, delete Draft `deleteFaq`.
- Components: Tabs, DataTable, Modal, Input, Textarea, ConfirmDialog, StatusBadge
- Service functions: `listFaqs`, `createFaq`, `updateFaq`, `changeFaqStatus`, `deleteFaq`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Priority: Should.
- The AI must NOT:
  - answer is plain text max 2000 chars; show a counter.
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

- 9 pages + the component done in light and dark; diary and report reviews need a remark for Changes.
- Cross-test with Sameer (diary, report) and with Noziya (coordinator publishes news, admin sees it).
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
