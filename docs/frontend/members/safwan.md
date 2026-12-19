# Frontend task card: Safwan

> Paste this file TOGETHER WITH: (1) the GitHub zip of the repo, (2) `design-system/COLOR_PALETTE.md`, (3) `design-system/DESIGN_SYSTEM.md`, (4) `design-system/reference/homepage-mockup.jpg`, (5) `docs/frontend/00_COMMON_READ_FIRST.md`. Then say: 'Context loaded? Start with page 1.'

**Role:** Team member. Owns 6 student pages (Dashboard, Profile, Browse, Details, My Applications, My OJT) and 2 website admin pages (Success Stories, Partner Companies).  
**Reviewer:** Faiz  
**Pages:** 8  
**Priority note:** Order: Browse, OpportunityDetails, MyApplications, Profile, MyOJT, Dashboard, then the two website pages (Should).

## 0. THE DATA RULE (most important)

Every piece of data on screen must come from MongoDB through the backend API, using the service functions of `src/services/`. Never write static or sample data in a page. Never invent a field name: use the names in the 'Data contract' of each page. If a field you need is missing in the real JSON, tell Faiz / the backend owner; do not hard-code it. Prove it with the 5 checks at the end of every page (change a value in Atlas, reload, the page must change).

Backend status legend: WIRED = route works and the JSON shape was read from the backend code. CODE = backend code exists but the route is not connected in this zip yet. NONE = backend not built yet (use the Blueprint contract and confirm in Postman). Ids: some endpoints return `id`, others `_id`: always use `idOf(row)`; lists may be `{items,page,limit,total}` or a plain array: use `asItems(data)` (both in `utils/data.js`).

## 1. Pages summary

| # | Page | Route | Backend status |
|---|---|---|---|
| 1 | `pages/student/Dashboard.jsx` | `/student/dashboard` | WIRED |
| 2 | `pages/student/Profile.jsx` | `/student/profile` | WIRED |
| 3 | `pages/student/BrowseOpportunities.jsx` | `/student/opportunities` | WIRED |
| 4 | `pages/student/OpportunityDetails.jsx` | `/student/opportunities/:id` | WIRED |
| 5 | `pages/student/MyApplications.jsx` | `/student/applications` | WIRED |
| 6 | `pages/student/MyOJT.jsx` | `/student/my-ojt` | WIRED |
| 7 | `pages/admin/website/SuccessStories.jsx` | `/admin/website/stories` | WIRED2 |
| 8 | `pages/admin/website/PartnerCompanies.jsx` | `/admin/website/partners` | WIRED2 |

## 2. Shared files you own or build

- none (use the shared components)

## 3. Service files you use (every function already exists)

- `services/studentService.js`
- `services/websiteService.js (stories W13-W17, partners W18-W22)`

## 4. WHERE TO START

1. Pull dev with the foundation. Log in as a test student (ayesha.khan@aisc.edu, password Test@1234, test database only). Use kabir.joshi@aisc.edu for the two-offers test (S15).
2. Backend for your 10 endpoints already exists: open each page with the real API from day one.

## 5. Pages (build in this order)

### 1. Student Dashboard (`pages/student/Dashboard.jsx`)
- Route: `/student/dashboard` | Scenarios / tests: S10, S11, step 2, step 9
- Layout (top to bottom): PageHeader | banner(s) | 4 StatCards + ProgressRing | 2 cards (current OJT, latest applications) | announcements card
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - Banner when verification is Pending ('Verification pending') or resume missing (link to Profile).
  - StatCards: applications, approved hours (X / 120), unread notifications. ProgressRing for approved hours.
  - Cards: current OJT summary (company, mentor, status), latest 5 applications with StatusBadge, latest announcements.
- DATA CONTRACT (where every value comes from):
  - Verification banner: `profile.verificationStatus` (students.verificationStatus: Pending | Verified | Rejected) and `profile.rejectReason`; resume banner when `profile.missingProfileFields` contains `resumeUrl`. Source: `studentService.getMyProfile()`.
  - StatCard 'Applications' = `total` of `studentService.getMyApplications({limit:1})` (applications collection, studentId = you). StatCard 'Offers waiting' = count of items with `canRespond === true` (call with status 'Selected').
  - Hours ring and StatCard: `ojt.current.hours` = { approved, pending, required, remaining, percent } from `studentService.getMyOjt()` (computed from attendances). Show nothing fake when `current` is null: show EmptyState 'No placement yet'.
  - Current OJT card: `ojt.current.company.name`, `ojt.current.opportunity.title`, `ojt.current.mentor.name`, `ojt.current.status` (assignedojts.status) as StatusBadge. If `ojt.awaitingAssignment` exists show its `message`.
  - Latest applications: first 5 of `getMyApplications` -> `item.opportunity.title`, `item.company.name`, `item.status`, `item.appliedOn` (formatDateOnly).
  - Announcements: `announcementService.listAnnouncements()` returns a plain ARRAY of announcements docs { _id, title, message, audience, publishedOn, expiresOn }; show the first 3.
- Actions (what each button calls):
  - Page load -> 4 independent `useFetch` calls (profile, applications, ojt, announcements). Each block shows its own loading / error / Retry; one failing block must not blank the page.
- Components: StatCard, ProgressRing, Card, StatusBadge, DataState
- Service functions: `getMyProfile`, `getMyApplications`, `getMyOjt`, `listAnnouncements`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Never show mock numbers.
- The AI must NOT:
  - Do not call `getStudentDashboard` (Sameer's endpoint, not built) unless it works; the page must not wait for it.
  - Do not compute hours yourself: use `hours.percent`.
  - No hard-coded greeting names: user name comes from `useAuth().user.name`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 2. My Profile (`pages/student/Profile.jsx`)
- Route: `/student/profile` | Scenarios / tests: S10, S11, TC-O05
- Layout (top to bottom): PageHeader | Card 'Profile' (form) | Card 'Resume' | Card 'Verification status'
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - Form card: name, department, year, CGPA, phone, skills (tag input, max 20). Read-only: roll number, email, verification StatusBadge. Resume card: current file link (opens through fileService.openPrivateFile) + upload (PDF/DOCX max 5 MB, FormData field `file`).
- DATA CONTRACT (where every value comes from):
  - Form values come from `studentService.getMyProfile()` = { id, email, name, rollNumber, department, year, cgpa, phone, skills[], profilePhotoUrl, resumeUrl, isVerified, verificationStatus, rejectReason, missingProfileFields[] } (students + users.email).
  - Editable: `name, department, year, cgpa, phone, skills`. Read-only: `email, rollNumber, verificationStatus`. Skills is an array of strings (tag input), max 20.
  - Resume card: `resumeUrl` is a path like `/files/resumes/abc.pdf` -> button 'View resume' calls `openByApiPath(resumeUrl)` (fileService). No resume -> EmptyState with upload button.
  - Missing-fields hint: show `missingProfileFields` as a list 'Complete these to apply: ...'.
- Actions (what each button calls):
  - Save -> `updateMyProfile({name, department, year, cgpa, phone, skills})` -> toast 'Profile saved' -> reload. 400 messages are shown under the form.
  - Upload -> build `FormData`, `fd.append('file', file)` -> `uploadResume(fd)` -> response { hasResume, resumeUrl } -> reload. Check type PDF/DOCX and size <= 5 MB BEFORE upload.
- Components: Input, Select, Button, Card, StatusBadge, useToast
- Service functions: `getMyProfile`, `updateMyProfile`, `uploadResume`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - Send only the fields allowed by the API (name, department, year, cgpa, phone, skills). Others give 400.
- The AI must NOT:
  - Never send `isVerified`, `verificationStatus`, `verifiedByCoordinatorId` (server rejects).
  - CGPA is a number 0-10 (use type=number step 0.01), year is a number.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 3. Browse OJT (`pages/student/BrowseOpportunities.jsx`)
- Route: `/student/opportunities` | Scenarios / tests: S13, TC-O07
- Layout (top to bottom): PageHeader | Card: FilterBar + card grid (3 cols desktop, 1 mobile) | Pagination
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - FilterBar: keyword, location, mode (onsite/remote/hybrid), duration, skills (comma separated). Grid of opportunity cards: company, title, location, mode, duration, seats left, last date, 'View Details'.
  - Pagination. Empty state 'No opportunities match your filters'.
- DATA CONTRACT (where every value comes from):
  - List = `studentService.listOpportunities({keyword, location, mode, duration, skills, page, limit})` -> `{ items, page, limit, total }`.
  - Card: `item.title`, `item.company.name` + `item.company.city`, `item.skills[]` (chips, max 4), `item.mode`, `item.location`, `item.duration`, `item.isPaid` ('Paid' / 'Unpaid'), `item.seatsLeft` ('X seats left'), `item.lastDate` (formatDateOnly), `item.myApplication?.status` (StatusBadge 'Applied' etc. if already applied).
  - Filters: keyword text, location text, mode Select (onsite, remote, hybrid), duration text, skills text (comma separated). Debounce text inputs 400 ms; reset to page 1 on any filter change.
- Actions (what each button calls):
  - Card click or 'View Details' -> `buildPath(PATHS.STUDENT.OPPORTUNITY_DETAILS, {id: item.id})`.
- Components: FilterBar, Select, Card, Pagination, DataState
- Service functions: `listOpportunities`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - The API already hides closed, full and unapproved-company posts. Do not re-filter.
- The AI must NOT:
  - Do not filter out closed/full posts on the client: the API returns only Open, approved-company, before-last-date, seats-left posts for students.
  - Do not show an Apply button here; applying happens on the details page.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 4. Opportunity Details (`pages/student/OpportunityDetails.jsx`)
- Route: `/student/opportunities/:id` | Scenarios / tests: S10 to S13, TC-O05, TC-O06
- Layout (top to bottom): PageHeader (back link) | Card 'Details' | Card 'About the company' | Card 'Apply'
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - Details card (title, company, description, skills, mode, location, duration, stipend, seats, last date).
  - Apply card: optional cover note (max 500) + Apply Now. When the API says the student cannot apply (not verified, no resume, already applied, closed, full, active OJT) show the reason and disable the button (the server also rejects).
- DATA CONTRACT (where every value comes from):
  - `studentService.getOpportunity(id)` returns the list fields plus `description`, `company` { id, name, city, state, website, description } and `apply` { canApply, reasons[{code, message}], myApplication }.
  - Apply card: if `apply.canApply` true -> cover note textarea (max 500) + 'Apply Now'. If false -> show every `apply.reasons[].message` (codes: STUDENT_NOT_VERIFIED, RESUME_REQUIRED, PROFILE_INCOMPLETE, OPPORTUNITY_CLOSED, DEADLINE_PASSED, OPPORTUNITY_FULL, ALREADY_APPLIED, ACTIVE_OJT) and disable the button. If `apply.myApplication` exists show its StatusBadge and a link to My Applications.
  - Company website: `company.website` as external link (`rel="noopener noreferrer"`).
- Actions (what each button calls):
  - Apply Now -> `applyToOpportunity({opportunityId: id, coverNote})` -> 201 { id, opportunityId, status, appliedOn, coverNote } -> toast + go to My Applications. Errors (400/403/409) show `getErrorMessage(err)`.
- Components: Card, Textarea, Button, StatusBadge, ConfirmDialog
- Service functions: `getOpportunity`, `applyToOpportunity`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not decide eligibility yourself: trust `apply.canApply` and `apply.reasons`.
  - Button must show a loading state and block double click.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 5. My Applications (`pages/student/MyApplications.jsx`)
- Route: `/student/applications` | Scenarios / tests: S12, S14, S15, S16, TC-O08, TC-O09
- Layout (top to bottom): PageHeader | Tabs (All, Applied, Under Review, Selected, Offer Accepted, Rejected, Withdrawn, Offer Declined) | Card with list
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - Tabs by status. Cards or table: company, role, applied on, StatusBadge, Timeline.
  - Actions: Withdraw (only Applied / Under Review, ConfirmDialog). When Selected: Accept / Decline buttons with offer expiry date; Accept explains that other applications will be withdrawn.
- DATA CONTRACT (where every value comes from):
  - `studentService.getMyApplications({status, page, limit})` -> `{items,page,limit,total}`; item = { id, status, appliedOn, reviewedOn, coverNote, offerExpiresOn, offerExpired, rejectReason, canWithdraw, canRespond, opportunity{id,title,location,mode,duration,status}, company{id,name} }.
  - Row: title (`opportunity.title`), company (`company.name`), `appliedOn`, StatusBadge(`status`). For Selected show 'Offer valid until' `offerExpiresOn`; if `offerExpired` show StatusBadge 'Expired'. For Rejected show `rejectReason`.
  - Buttons are driven ONLY by flags: Withdraw visible when `canWithdraw`; Accept / Decline visible when `canRespond`.
- Actions (what each button calls):
  - Withdraw -> ConfirmDialog -> `withdrawApplication(id)` -> reload.
  - Accept -> ConfirmDialog explaining other applications get withdrawn -> `respondToOffer(id, {action:'accept'})` -> response { id, status, nextStep, closedApplications[] } -> toast `nextStep` -> reload.
  - Decline -> `respondToOffer(id, {action:'decline'})`.
- Components: Tabs, DataTable, Timeline, ConfirmDialog, StatusBadge, Pagination
- Service functions: `getMyApplications`, `withdrawApplication`, `respondToOffer`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - After accept: reload the list; show 'Waiting for mentor assignment'.
- The AI must NOT:
  - Do not enable buttons from `status` alone; use `canWithdraw` / `canRespond`.
  - The `action` values are lowercase 'accept' and 'decline'.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 6. My OJT (`pages/student/MyOJT.jsx`)
- Route: `/student/my-ojt` | Scenarios / tests: S22, step 11
- Layout (top to bottom): PageHeader | (current) Card summary + Card hours | (awaiting) Card | Card 'Past placements'
- Backend status: **WIRED** - WIRED, response shape read from backend code
- What it must show and do:
  - Header card: company, supervisor, mentor (name, email), start and end dates, StatusBadge. Hours: ProgressRing + 'Approved X / Y, Pending Z'. Quick links to Attendance and Diary.
  - Empty state before assignment: 'No placement yet'.
- DATA CONTRACT (where every value comes from):
  - `studentService.getMyOjt()` -> { current, awaitingAssignment, past[] }.
  - `current` = { id, status, opportunity{id,title,mode,location}, company{id,name,...}, startDate, endDate, applicationId, requiredHours, hours{approved,pending,required,remaining,percent}, mentor{id,name,email,department,designation}, supervisor{id,name,email,designation}, terminateReason }.
  - Show mentor and supervisor with `mailto:` links; hours with ProgressRing(`hours.approved`, `hours.required`) and text 'Approved X, Pending Y, Remaining Z'. If `status` is Terminated show `terminateReason` in a danger-toned Card.
  - `awaitingAssignment` = { applicationId, status, opportunity, company, message }: show the `message`.
  - `past[]` = { id, status, opportunity, company, startDate, endDate } in a small DataTable.
- Components: Card, ProgressRing, StatusBadge, EmptyState
- Service functions: `getMyOjt`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Do not invent a certificate link here; certificates are on the Certificates page.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 7. Success Stories (admin) (`pages/admin/website/SuccessStories.jsx`)
- Route: `/admin/website/stories` | Scenarios / tests: S63, S64, TC-W14, TC-W15
- Layout (top to bottom): PageHeader (Create) | Tabs by status | DataTable | Modal form
- Backend status: **WIRED2** - WIRED in the backend zip, response shape NOT read yet (check Postman)
- What it must show and do:
  - Tabs by status (Draft, Published, Archived). DataTable with actions. Create/Edit Modal: student name, department, batch year, company name, quote, photo (MediaPicker), display order, consent checkbox 'Student gave written consent'.
  - Publish returns 400 'Student consent required' when unchecked: show the message. Delete only for Draft; Published must be archived first (409 message).
- DATA CONTRACT (where every value comes from):
  - Backend routes are wired (`/admin/website/stories`). Story fields (successstories): `id, studentName, department, batchYear, companyName, quote, photoMediaId, displayOrder, consentConfirmed, status, publishedOn`. Confirm exact JSON in Postman before coding the columns.
  - Columns: photo (from the media URL in the response), studentName, department + batchYear, companyName, displayOrder, consent (Yes / No badge), StatusBadge(status).
  - Form: studentName(2-80), department, batchYear (number), companyName, quote (plain text, max 500), photo via `MediaPicker` (stores `photoMediaId`), displayOrder (number), `consentConfirmed` checkbox.
- Actions (what each button calls):
  - Create -> `createStory(body)`; edit -> `updateStory(id, body)`; Publish / Archive -> `changeStoryStatus(id, {action:'publish'|'archive'})` (400 'Student consent required' shown as is); Delete (Draft only) -> `deleteStory(id)` (409 -> 'Archive first').
- Components: Tabs, DataTable, Modal, Checkbox, MediaPicker, ConfirmDialog, StatusBadge
- Service functions: `listStories`, `createStory`, `updateStory`, `changeStoryStatus`, `deleteStory`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Priority: Should.
- The AI must NOT:
  - Never publish from the client without showing the server message; the server owns the consent rule.
  - Quote is plain text: do not allow HTML.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 8. Partner Companies (admin) (`pages/admin/website/PartnerCompanies.jsx`)
- Route: `/admin/website/partners` | Scenarios / tests: S66, TC-W17
- Layout (top to bottom): PageHeader (Create) | DataTable | Modal form
- Backend status: **WIRED2** - WIRED in the backend zip, response shape NOT read yet (check Postman)
- What it must show and do:
  - DataTable: logo thumbnail, name, website, linked company approval status (StatusBadge) with note 'Hidden publicly while the company is not Approved'. Create/Edit Modal: name, logo (MediaPicker), website URL, display order, optional company id.
  - Publish / Archive / Delete (Draft only).
- DATA CONTRACT (where every value comes from):
  - Routes wired (`/admin/website/partners`). Fields (partnercompanies): `id, name, logoMediaId, website, companyId, displayOrder, status, publishedOn` + linked company approval status for the table. Confirm JSON in Postman.
  - Columns: logo, name, website, linked company (companyId + its approvalStatus StatusBadge), displayOrder, StatusBadge(status). Info note when the company is not Approved: 'Hidden on the public site until the company is Approved'.
- Actions (what each button calls):
  - Create -> `createPartner(body)`, edit -> `updatePartner(id, body)`, publish/archive -> `changePartnerStatus(id,{action})`, delete Draft -> `deletePartner(id)`.
- Components: DataTable, Modal, MediaPicker, StatusBadge, ConfirmDialog
- Service functions: `listPartners`, `createPartner`, `updatePartner`, `changePartnerStatus`, `deletePartner`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Priority: Should.
- The AI must NOT:
  - `website` must be a valid https URL (validate on the client too).
  - companyId is optional; do not make it required.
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

- 8 pages done in light and dark; Apply, Withdraw, Accept, Decline flows work against the real API.
- Cross-test with Hafsa: apply, select, accept offer. Stories consent and partner-hidden test with Hafsa (S63, S66).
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
