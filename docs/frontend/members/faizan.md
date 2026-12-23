# Frontend task card: Faizan

> Paste this file TOGETHER WITH: (1) the GitHub zip of the repo, (2) `design-system/COLOR_PALETTE.md`, (3) `design-system/DESIGN_SYSTEM.md`, (4) `design-system/reference/homepage-mockup.jpg`, (5) `docs/frontend/00_COMMON_READ_FIRST.md`. Then say: 'Context loaded? Start with page 1.'

**Role:** Team member + design-system guardian. Owns the shared UI layer and the Admin module (7 pages) plus 4 website admin pages.  
**Reviewer:** Faiz  
**Pages:** 11  
**Priority note:** Priority order: foundation merge > Settings, Users > Dashboard > Page Content, Site Settings, Contact Messages (Must) > Analytics, Reports, ExportData, AuditLog, Website Dashboard (Should).

## 0. THE DATA RULE (most important)

Every piece of data on screen must come from MongoDB through the backend API, using the service functions of `src/services/`. Never write static or sample data in a page. Never invent a field name: use the names in the 'Data contract' of each page. If a field you need is missing in the real JSON, tell Faiz / the backend owner; do not hard-code it. Prove it with the 5 checks at the end of every page (change a value in Atlas, reload, the page must change).

Backend status legend: WIRED = route works and the JSON shape was read from the backend code. CODE = backend code exists but the route is not connected in this zip yet. NONE = backend not built yet (use the Blueprint contract and confirm in Postman). Ids: some endpoints return `id`, others `_id`: always use `idOf(row)`; lists may be `{items,page,limit,total}` or a plain array: use `asItems(data)` (both in `utils/data.js`).

## 1. Pages summary

| # | Page | Route | Backend status |
|---|---|---|---|
| 1 | `pages/admin/Dashboard.jsx` | `/admin/dashboard` | NONE |
| 2 | `pages/admin/Users.jsx` | `/admin/users` | NONE |
| 3 | `pages/admin/Analytics.jsx` | `/admin/analytics` | NONE |
| 4 | `pages/admin/Reports.jsx` | `/admin/reports` | NONE |
| 5 | `pages/admin/ExportData.jsx` | `/admin/export` | NONE |
| 6 | `pages/admin/Settings.jsx` | `/admin/settings` | NONE |
| 7 | `pages/admin/AuditLog.jsx` | `/admin/audit-log` | NONE |
| 8 | `pages/admin/website/WebsiteDashboard.jsx` | `/admin/website` | NONE |
| 9 | `pages/admin/website/PageContent.jsx` | `/admin/website/pages` | NONE |
| 10 | `pages/admin/website/SiteSettings.jsx` | `/admin/website/site` | NONE |
| 11 | `pages/admin/website/ContactMessages.jsx` | `/admin/website/messages` | NONE |

## 2. Shared files you own or build

- components/layout/* (Sidebar, topbars, navbar, footers, Logo, ThemeToggle, UserMenu)
- components/common/* (changes only after agreement; you review every change)
- tailwind.config.js, styles/tokens.css, styles/index.css, constants/statusColors.js, routes/paths.js, routes/navConfig.js, scripts/check-ui.mjs

## 3. Service files you use (every function already exists)

- `services/adminService.js`
- `services/websiteService.js (sections W1-W7, W26-W28)`

## 4. WHERE TO START

1. Day 0: merge the foundation zip into the repo (see MERGE_INSTRUCTIONS.md), run `npm run install:all`, `npm run dev:frontend`, open http://localhost:5173/design in light and dark. Fix anything that looks wrong, then announce 'frontend foundation ready' to the team.
2. Replace the temporary AISC monogram in components/layout/Logo.jsx with the real logo file (src/assets/logos/aisc-logo.png). One file only.
3. Check that /login stub pages open for every role layout (log in with the test accounts of the Blueprint, password Test@1234, test database only).

## 5. Pages (build in this order)

### 1. Admin Dashboard (`pages/admin/Dashboard.jsx`)
- Route: `/admin/dashboard` | Scenarios / tests: step 23, TC-M07
- Layout (top to bottom): PageHeader | StatCards
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - StatCard row (4 columns): students, companies, opportunities, ongoing OJTs. Second row: applications, completed OJTs, pending approvals.
  - Card 'Recent activity' (last audit rows) and quick links to Users, Settings, Audit Log.
- DATA CONTRACT (where every value comes from):
  - `getAdminDashboard()` -> counts from users, students, companies, ojtopportunities, applications, assignedojts (names to confirm in Postman).
- Components: StatCard, Card, DataState, PageHeader
- Service functions: `getAdminDashboard`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Numbers must match the database (TC-M07).
- The AI must NOT:
  - Totals must equal database counts (TC-M07).
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 2. Manage Users (`pages/admin/Users.jsx`)
- Route: `/admin/users` | Scenarios / tests: S41, S42, TC-M01 to TC-M03
- Layout (top to bottom): PageHeader | FilterBar | DataTable | Modal
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - FilterBar: search, role Select, status Select. DataTable: name, email, role, StatusBadge(status), actions.
  - Header action 'Create user' opens Modal: role (Faculty, CollegeCoordinator, Administrator), name, email, department, designation. Temporary password is emailed (never shown).
  - Row actions: Suspend, Reactivate, Reset password, Delete (ConfirmDialog). Last active Administrator and own account show the API error message (S42).
- DATA CONTRACT (where every value comes from):
  - `listUsers({role,status,page,limit})` -> items from users + profile name: `_id/id, email, role, status, name, createdAt`.
- Actions (what each button calls):
  - Create -> `createUser({role,name,email,department,designation})`; actions -> `updateUser(id,{action})`; reset -> `resetUserPassword(id)`.
- Components: DataTable, FilterBar, Modal, ConfirmDialog, StatusBadge, Pagination
- Service functions: `listUsers`, `createUser`, `updateUser`, `resetUserPassword`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - Roles for creation: Faculty, CollegeCoordinator, Administrator only.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 3. Analytics (`pages/admin/Analytics.jsx`)
- Route: `/admin/analytics` | Scenarios / tests: step 23
- Layout (top to bottom): PageHeader | StatCards | charts
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Totals row (StatCard). Department-wise and company-wise charts, placement-to-application ratio.
  - Charts: use ONE small wrapper in components/charts/ built with plain SVG or CSS bars (no new chart library without approval). Colours only from the palette (brand-500, cyan-400, ice-400).
- DATA CONTRACT (where every value comes from):
  - `getAnalytics()` -> totals, department-wise and company-wise arrays, placement-to-application ratio.
- Components: StatCard, Card, DataState
- Service functions: `getAnalytics`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- The AI must NOT:
  - No chart library without approval: use CSS / SVG bars.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 4. System reports (`pages/admin/Reports.jsx`)
- Route: `/admin/reports` | Scenarios / tests: TC-M06
- Layout (top to bottom): FilterBar | DataTable
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Filters (date range, department, status) and a DataTable of results. Buttons to export CSV.
- DATA CONTRACT (where every value comes from):
  - `getAdminReports(params)`.
- Components: FilterBar, DataTable, Button
- Service functions: `getAdminReports`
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

### 5. Export Data (`pages/admin/ExportData.jsx`)
- Route: `/admin/export` | Scenarios / tests: step 23, TC-M06
- Layout (top to bottom): 4 cards
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Four cards: Users, Applications, OJT, Evaluations. Each has a Download CSV button (shows spinner while the Blob loads) and uses saveBlob(blob, 'users.csv').
- DATA CONTRACT (where every value comes from):
  - `exportData(type)` Blob (CSV).
- Actions (what each button calls):
  - `saveBlob(blob, type + '.csv')`.
- Components: Card, Button, useToast
- Service functions: `exportData`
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

### 6. System Settings (`pages/admin/Settings.jsx`)
- Route: `/admin/settings` | Scenarios / tests: step 0, TC-M04
- Layout (top to bottom): Form card | overrides card
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - One form card: required hours, daily max hours, mentor limit, pass mark, offer validity days, academic year. Info note: 'Changes affect only new OJTs'.
  - Overrides card: Re-open rejected company (needs reason), Unlock evaluation (reason), Revoke certificate (reason). Use ConfirmDialog with needReason.
- DATA CONTRACT (where every value comes from):
  - `getSettings()` -> settings _id 'global': `requiredHours, dailyMaxHours, mentorLimit, passMark, offerValidityDays, academicYear`.
- Actions (what each button calls):
  - `updateSettings(body)`; overrides: `reopenCompany`, `unlockEvaluation`, `revokeCertificate` each with `{reason}`.
- Components: Input, Button, Card, ConfirmDialog
- Service functions: `getSettings`, `updateSettings`, `reopenCompany`, `unlockEvaluation`, `revokeCertificate`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - Numbers: use type=number with min/max shown in the hint.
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

### 7. Audit Log (`pages/admin/AuditLog.jsx`)
- Route: `/admin/audit-log` | Scenarios / tests: S35, TC-M05, TC-W19
- Layout (top to bottom): FilterBar | DataTable | Modal
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - DataTable (read-only): when (formatTimestampIST), actor, action, entity, entity id, reason. Row click opens Modal with before / after JSON shown as readable key-value pairs.
  - Filters: action, entity, date range.
- DATA CONTRACT (where every value comes from):
  - `listAuditLog(params)` -> auditlogs: `id, actorUserId, action, entity, entityId, before, after, reason, at`.
- Components: DataTable, FilterBar, Modal
- Service functions: `listAuditLog`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Append-only: no edit or delete buttons.
- The AI must NOT:
  - Read-only.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 8. Website Dashboard (`pages/admin/website/WebsiteDashboard.jsx`)
- Route: `/admin/website` | Scenarios / tests: step 0, S50
- Layout (top to bottom): StatCards | audit table
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - StatCards: Published and Draft counts per type (pages, news, FAQs, stories, partners), unread contact messages. Card with the last 10 website audit rows. Links to each website page.
- DATA CONTRACT (where every value comes from):
  - `getWebsiteDashboard()` -> Published / Draft counts per type, unread messages, last 10 website audit rows.
- Components: StatCard, Card, DataTable
- Service functions: `getWebsiteDashboard`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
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

### 9. Page Content (`pages/admin/website/PageContent.jsx`)
- Route: `/admin/website/pages` | Scenarios / tests: S51, S52, S53, S67, TC-W02 to TC-W04, TC-W18
- Layout (top to bottom): Tabs | section forms | action bar
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Tabs: Home, About, Contact. Each page lists its FIXED sections (home: hero, highlights, process; about: intro, vision, department; contact: intro, officeHours). Per section: title input, body textarea (plain text), image via MediaPicker.
  - Buttons: Save Draft, Publish, Rollback (enabled only when previous exists). Badge 'Draft pending' when a draft exists. Always send the `version` you loaded.
  - 409 'Content changed, reload' shows an ErrorState-style banner with a Reload button (S67). Never overwrite silently.
- DATA CONTRACT (where every value comes from):
  - `listPages()` -> [{ pageKey, published{sections,publishedOn}, draft{sections,updatedOn}|null, previous{sections}|null, version }].
- Actions (what each button calls):
  - `savePageDraft(pageKey,{version,sections})`; `publishPage(pageKey,{version})`; `rollbackPage(pageKey,{version})`; 409 -> reload banner.
- Components: Tabs, Input, Textarea, MediaPicker, ConfirmDialog, StatusBadge
- Service functions: `listPages`, `savePageDraft`, `publishPage`, `rollbackPage`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Admin cannot add or delete sections.
  - No HTML editor: plain text only.
- The AI must NOT:
  - Send back the `version` you loaded.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 10. Site Settings (`pages/admin/website/SiteSettings.jsx`)
- Route: `/admin/website/site` | Scenarios / tests: step 0
- Layout (top to bottom): Form card
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Single form card: college name, tagline, logo (MediaPicker), address, phone, email, map link, social links (facebook, instagram, linkedin, youtube), footer text. One Save button.
- DATA CONTRACT (where every value comes from):
  - `getSiteSettings()` -> sitesettings doc (see Contact fields).
- Actions (what each button calls):
  - `updateSiteSettings(body)`.
- Components: Input, Textarea, MediaPicker, Button
- Service functions: `getSiteSettings`, `updateSiteSettings`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - Saved values appear in the public navbar and footer.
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

### 11. Contact Messages (`pages/admin/website/ContactMessages.jsx`)
- Route: `/admin/website/messages` | Scenarios / tests: S58, S61, step 26, TC-W12
- Layout (top to bottom): Tabs | DataTable | Modal
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Tabs by status (New, Read, Replied, Closed) + DataTable (name, subject, date, StatusBadge). Row click opens a detail Modal: full message, sender email and phone, internal note textarea, buttons Mark Replied and Close.
  - Opening a New message marks it Read (the API does it). Status can never go back to New.
- DATA CONTRACT (where every value comes from):
  - `listMessages({status,page,limit})` -> contactmessages: `id, name, email, phone, subject, message, status, internalNote, createdAt` (no ipHash).
- Actions (what each button calls):
  - Open -> `getMessage(id)`; Replied / Closed -> `updateMessage(id,{status,internalNote})`.
- Components: Tabs, DataTable, Modal, Textarea, StatusBadge
- Service functions: `listMessages`, `getMessage`, `updateMessage`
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

## 6. WHERE TO FINISH

- All 11 pages done and shown in light and dark.
- You reviewed the PRs of the other 6 members with `npm run check:ui` and `npm run build` on the PR branch.
- UAT steps 0, 23, 25, 26 (your parts) pass; test pair: Junaid + you for public site and contact messages.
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
