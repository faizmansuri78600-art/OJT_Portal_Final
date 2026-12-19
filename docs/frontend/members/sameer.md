# Frontend task card: Sameer

> Paste this file TOGETHER WITH: (1) the GitHub zip of the repo, (2) `design-system/COLOR_PALETTE.md`, (3) `design-system/DESIGN_SYSTEM.md`, (4) `design-system/reference/homepage-mockup.jpg`, (5) `docs/frontend/00_COMMON_READ_FIRST.md`. Then say: 'Context loaded? Start with page 1.'

**Role:** Team member. Owns 7 student pages: Attendance, Weekly Diary, Diary Entry, Reports, Certificates, Notifications, Settings.  
**Reviewer:** Faiz  
**Pages:** 7  
**Priority note:** Order: Attendance, WeeklyDiary, DiaryEntry, Reports, Certificates, Notifications, Settings.

## 0. THE DATA RULE (most important)

Every piece of data on screen must come from MongoDB through the backend API, using the service functions of `src/services/`. Never write static or sample data in a page. Never invent a field name: use the names in the 'Data contract' of each page. If a field you need is missing in the real JSON, tell Faiz / the backend owner; do not hard-code it. Prove it with the 5 checks at the end of every page (change a value in Atlas, reload, the page must change).

Backend status legend: WIRED = route works and the JSON shape was read from the backend code. CODE = backend code exists but the route is not connected in this zip yet. NONE = backend not built yet (use the Blueprint contract and confirm in Postman). Ids: some endpoints return `id`, others `_id`: always use `idOf(row)`; lists may be `{items,page,limit,total}` or a plain array: use `asItems(data)` (both in `utils/data.js`).

## 1. Pages summary

| # | Page | Route | Backend status |
|---|---|---|---|
| 1 | `pages/student/Attendance.jsx` | `/student/attendance` | NONE |
| 2 | `pages/student/WeeklyDiary.jsx` | `/student/diary` | NONE |
| 3 | `pages/student/DiaryEntry.jsx` | `/student/diary/:weekNo` | NONE |
| 4 | `pages/student/Reports.jsx` | `/student/reports` | NONE |
| 5 | `pages/student/Certificates.jsx` | `/student/certificates` | NONE |
| 6 | `pages/student/Notifications.jsx` | `/student/notifications` | NONE |
| 7 | `pages/student/Settings.jsx` | `/student/settings` | NONE |

## 2. Shared files you own or build

- none (NotificationList already exists in components/common)

## 3. Service files you use (every function already exists)

- `services/studentActivityService.js`
- `services/notificationService.js (use only)`

## 4. WHERE TO START

1. Pull dev with the foundation. Test accounts (password Test@1234, test database only): sana.iqbal@aisc.edu (AJ003 Ongoing, mixed attendance) for Attendance and Diary; imran.baig@aisc.edu (AJ004, 120/120 hours) for Reports and Certificates.
2. Your backend endpoints may still be stubs: build the page with the real service function and show the ErrorState until the endpoint is ready. Do not add mock data to the final code.

## 5. Pages (build in this order)

### 1. Attendance (`pages/student/Attendance.jsx`)
- Route: `/student/attendance` | Scenarios / tests: S24 to S28, TC-J04 to TC-J09
- Layout (top to bottom): PageHeader | Card progress | Card today form | Card history table
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Top: ProgressBar (approved + pending vs required hours). Today's card: status (Present, Half Day, Absent), hours (0.5 to 8, Half Day max 4, Absent 0), task note; Save. Disabled with a message when the OJT is not Ongoing or hours are complete.
  - History: calendar or DataTable with approval StatusBadge. Rejected rows show the company's reason and an Edit and resubmit button.
- DATA CONTRACT (where every value comes from):
  - `getMyAttendance(params)` -> history + summary. Collection attendances: `_id, assignedOjtId, date (YYYY-MM-DD), status (Present|Half Day|Absent), hoursLogged, approvalStatus (Pending|Approved|Rejected), rejectReason, taskNote, addedByCompany`. Summary: approved hours and pending hours versus required hours (use the names the API returns).
  - Progress: ProgressBar(approved + pending, requiredHours). Table: date, status, hoursLogged, taskNote, StatusBadge(approvalStatus), rejectReason.
- Actions (what each button calls):
  - Save -> `markAttendance({date: todayIST(), status, hoursLogged, taskNote})`; Edit pending/rejected -> `updateAttendance(id, body)`. Errors from rules R10 / S24-S27 are shown as returned.
- Components: ProgressBar, Select, Input, Textarea, DataTable, StatusBadge, Modal
- Service functions: `getMyAttendance`, `markAttendance`, `updateAttendance`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Date is always today (IST) from utils/formatDate todayIST(). Future dates cannot be picked.
- The AI must NOT:
  - Hours limits: Present 0.5-8, Half Day 0.5-4, Absent 0 (disable the hours input for Absent).
  - Date is always today in IST; never a date picker.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 2. Weekly Diary (`pages/student/WeeklyDiary.jsx`)
- Route: `/student/diary` | Scenarios / tests: S29, S30, TC-J10, TC-J11
- Layout (top to bottom): PageHeader | DataTable | button New week
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - List of weeks: week number, hours of the week (read-only), StatusBadge (Draft, Submitted, Approved, Changes Requested), Late badge, mentor remark. Button 'Open' goes to the entry page; 'New week' creates a draft.
- DATA CONTRACT (where every value comes from):
  - `getMyDiaries()` -> weeklyreports docs: `_id, weekNumber, status (Draft|Submitted|Approved|Changes Requested), isLate, submittedOn, facultyRemarks`.
  - Columns: week, StatusBadge(status), Late badge, submittedOn, facultyRemarks (shortened), 'Open' -> `buildPath(PATHS.STUDENT.DIARY_ENTRY,{weekNo: weekNumber})`.
- Actions (what each button calls):
  - New week -> `createDiary({weekNumber})` (week number comes from the placement start date: take the next number from the API, not from your own date maths).
- Components: DataTable, StatusBadge, Button
- Service functions: `getMyDiaries`, `createDiary`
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

### 3. Diary entry (`pages/student/DiaryEntry.jsx`)
- Route: `/student/diary/:weekNo` | Scenarios / tests: S29, S30
- Layout (top to bottom): PageHeader (back) | Card form | Card mentor remark
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Form: task assigned, work completed, skills learned, challenges (optional attachment). Hours of the week read-only. Buttons Save draft and Submit (ConfirmDialog).
  - Editable only in Draft or Changes Requested: otherwise read-only view with the mentor remark highlighted.
- DATA CONTRACT (where every value comes from):
  - Find the diary by `weekNumber` from `getMyDiaries()`. Fields (weeklyreports): `taskAssigned, workCompleted, learnings, challenges`.
- Actions (what each button calls):
  - Save draft -> `updateDiary(id, body)`; Submit -> ConfirmDialog -> `submitDiary(id)`. Editable only when status is Draft or Changes Requested.
- Components: Textarea, Button, StatusBadge, ConfirmDialog
- Service functions: `getMyDiaries`, `updateDiary`, `submitDiary`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Show `facultyRemarks` in a warning-toned Card when status is Changes Requested.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 4. Final Report (`pages/student/Reports.jsx`)
- Route: `/student/reports` | Scenarios / tests: S31, TC-J12
- Layout (top to bottom): PageHeader | Card upload | Card status
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Upload card (PDF/DOCX max 10 MB), enabled only when approved hours reach the requirement (otherwise show the hours gap). Status card: StatusBadge, mentor remark, re-upload allowed only after Changes Requested.
- DATA CONTRACT (where every value comes from):
  - `getMyFinalReport()` -> finalreports doc: `_id, fileUrl, submittedOn, status (Submitted|Approved|Changes Requested), facultyRemarks`, or null. Hours gate: approved vs required hours from `getMyOjt()` (Safwan's endpoint, verified).
- Actions (what each button calls):
  - Upload -> `FormData` field `file` (PDF/DOCX <= 10 MB) -> `uploadFinalReport(fd)`. Disable when approved hours < required (show the gap).
- Components: Card, Button, ProgressBar, StatusBadge
- Service functions: `uploadFinalReport`, `getMyFinalReport`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Re-upload only when status is Changes Requested.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 5. Certificates (`pages/student/Certificates.jsx`)
- Route: `/student/certificates` | Scenarios / tests: S37, TC-E09, TC-E10
- Layout (top to bottom): PageHeader | Card checklist | Card certificate
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Before issue: checklist card (hours done, both evaluations submitted, result finalised, marks vs pass mark). After issue: certificate card with number, issue date, verify code and Download PDF button (Blob + saveBlob). Below pass mark: friendly message from the result.
- DATA CONTRACT (where every value comes from):
  - `getMyCertificates()` -> certificates docs: `_id, assignedOjtId, issueDate, certificateUrl, status (Issued|Revoked), verifyCode`. Checklist: hours from `getMyOjt()`, result info from the API (names to confirm).
- Actions (what each button calls):
  - Download -> `downloadCertificate(id)` -> Blob -> `saveBlob(blob, id + '.pdf')`.
- Components: Card, Timeline, Button, StatusBadge
- Service functions: `getMyCertificates`, `downloadCertificate`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - A Revoked certificate shows a danger badge and no download button.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 6. Notifications (`pages/student/Notifications.jsx`)
- Route: `/student/notifications` | Scenarios / tests: step 3 to 22
- Layout (top to bottom): PageHeader | <NotificationList />
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Use the shared <NotificationList /> (already in components/common, provided by the foundation). Page only passes the role. Mark read on click, Mark all read button.
- DATA CONTRACT (where every value comes from):
  - no API data on this page
- Components: NotificationList, PageHeader
- Service functions: `listNotifications`, `markNotificationRead`, `markAllNotificationsRead`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Do not build a second notification list.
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

### 7. Settings (`pages/student/Settings.jsx`)
- Route: `/student/settings` | Scenarios / tests: S39
- Layout (top to bottom): PageHeader | Card Account | Card Appearance | Card Security
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Cards: Account (name, email, roll number read-only), Appearance (Light / Dark choice using useTheme().setTheme), Security (Change password form that calls authService.changePassword).
- DATA CONTRACT (where every value comes from):
  - Account: `authService.me()` (email, role, name, profile). Appearance: Light / Dark buttons using `useTheme().setTheme('light'|'dark')`. Security: `authService.changePassword({oldPassword,newPassword})` (8+ chars, letter and number).
- Components: Card, Input, Button, useTheme
- Service functions: `me`, `changePassword`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- The AI must NOT:
  - Hafsa copies this structure for the company Settings page: keep it clean.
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

- 7 pages done in light and dark; attendance rules S24-S28 and diary S29-S30 show correct messages.
- Cross-test with Ayesha (diary, final report) and Hafsa (attendance approval).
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
