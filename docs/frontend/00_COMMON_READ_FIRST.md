# AISC OJT Portal - Frontend Common Guide (READ FIRST)

Version 1.0, December 2026. For: Faizan, Junaid, Safwan, Sameer, Hafsa, Noziya, Ayesha. Reviewer: Faiz (Team Leader).
Stack: React 18, Vite, **Tailwind CSS 3**, react-router-dom 6, axios, lucide-react. Backend: Node + Express + MongoDB Atlas (141 endpoints).

## 1. How to use this with your AI (do this every time you start a new chat)

Paste or upload these 5 things, in this order, into ONE fresh chat of your AI tool:

1. **The GitHub zip** of the repo (or, if your AI cannot read zips, the files named in your task card).
2. **`design-system/COLOR_PALETTE.md`** (colours, light and dark).
3. **`design-system/DESIGN_SYSTEM.md`** (all UI rules).
4. **`design-system/reference/homepage-mockup.jpg`** (look and feel).
5. **This file + your own task card** `docs/frontend/members/<yourname>.md`.

Then send the first message written at the end of your task card. Give the AI ONE page at a time. If your AI cannot read the repo, use `design-system/PASTE_THIS_PROMPT.md` first. Never paste `.env`, passwords, tokens or the MongoDB URI.

## 2. Setup (once)

```
git pull origin dev
npm run install:all
cd frontend && copy .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm run dev:backend        # terminal 1 (backend needs its own .env, see Task 1 document)
npm run dev:frontend       # terminal 2 -> http://localhost:5173
```
Open http://localhost:5173/design : every shared component in the current theme (use the sun / moon button in the header of your page to switch). Branch: `git checkout -b feature/<module>-<short-name>`. Never push to `main` or `dev`.

## 3. The design must be identical everywhere (hard rules)

1. **Tailwind only, semantic colours only.** `bg-page`, `bg-surface`, `bg-surface-alt`, `border-line`, `text-heading`, `text-body`, `text-muted`, `text-link`, `bg-primary text-primary-fg`. Default Tailwind colours (`bg-blue-500`, `text-gray-700`) do not exist. No hex, no rgb, no inline colour style.
2. **Never write `dark:`.** Light and dark theme switch automatically. Your page must look right in both: test both.
3. **Fixed sizes:** sidebar `w-sidebar` (256px), topbar `h-topbar` (64px), dashboard footer `h-footer` (48px), public topbar `h-pub-topbar` (44px), navbar `h-navbar` (72px), buttons and inputs `h-control` (44px). Same for all five roles. You never edit the shell.
4. **Reuse components from `components/common`.** No second Button, Card, Table, Badge, Modal, Stat card. If something is missing, ask Faiz.
5. **Statuses only with `<StatusBadge status="..."/>`.** Never pick a colour for a status yourself.
6. **Icons only from `lucide-react`.** No emoji, no other icon package.
7. **Pages never call axios or fetch.** Use the functions in `src/services/*.js` (one function per endpoint is already written). URLs come from `routes/paths.js`.
8. **Every data block has 3 states:** loading, empty, error with Retry. Use `useFetch` + `DataState` or `DataTable`.
9. **No mock data, no hard-coded companies, people, news or website text.** Everything comes from the API. Website text is plain text: show it with `<PlainTextView />`. `dangerouslySetInnerHTML` is banned.
10. **Only edit your own files.** Replace the placeholder in your page file. Do not rename routes or files. Shared files (`components/common`, `components/layout`, `tailwind.config.js`, `styles/*`, `routes/*`, `constants/*`) change only through Faiz.

`npm run check:ui` (inside `frontend/`) finds most of these mistakes automatically. It must pass before every PR.

## 4. What the foundation already gives you

| Area | Files | Notes |
|---|---|---|
| Theme | `context/ThemeContext.jsx`, `components/layout/ThemeToggle.jsx` | Toggle in every header. Saved in localStorage. |
| Shells | `layouts/*`, `components/layout/*` | `StudentLayout` ... `AdminLayout` all render `DashboardShell`. Public and Auth shells too. |
| Navigation | `routes/paths.js`, `routes/navConfig.js`, `routes/AppRoutes.jsx` | 74 routes already registered, each page file is a placeholder with an OWNER comment. |
| UI kit | `components/common/*` | Button, Card, StatCard, PageHeader, StatusBadge, Field (Input, Select, Textarea, Checkbox), DataTable, Pagination, FilterBar, Modal, ConfirmDialog, Tabs, Progress, Timeline, Avatar, Toast, StateBox, PlainTextView, NotificationList |
| Data | `services/api.js` + 12 service files | 141 endpoint functions, `getErrorMessage(err)`, `unwrap` |
| Hooks | `useFetch`, `usePagination`, `useAuth`, `useTheme`, `usePublicSite` | |
| Utils | `formatDate.js` (IST, `15 Sep 2026`), `cn.js` | |
| Dev tools | `/design` gallery, `npm run check:ui` | |

## 5. Backend connection (how data flows)

- Base URL: `VITE_API_URL` (default `http://localhost:5000/api`). Only `services/api.js` knows it. The token is added automatically from `localStorage` (`Authorization: Bearer ...`). A 401 clears the session and goes to `/login?expired=1` (scenario S39).
- Every backend answer: `{ success, data, message, code }`. Service functions return only `data`. Lists return `data = { items, page, limit, total }` (use `Pagination`). Errors are thrown: show `getErrorMessage(err)` (it is the safe server message, for example "Student consent required"). Codes you may meet: `VALIDATION_ERROR` (400), 401, 403, 404, 409 (conflict, already processed, in use), 429 (too many requests), `NOT_IMPLEMENTED` (501: the backend endpoint is not ready yet).
- Login: `useAuth().signIn(email, password)` stores `{ token, user: { id, name, email, role, mustChangePassword } }`. Role values: `Student`, `CompanyCoordinator`, `Faculty`, `CollegeCoordinator`, `Administrator` (from `constants/roles.js`, never type them as strings). `ProtectedRoute` sends a user with `mustChangePassword` to `/change-password` and a wrong role to their own dashboard. The server checks everything again.
- Dates: `YYYY-MM-DD` strings (IST) for date-only fields and ISO timestamps for audit rows. Show them with `formatDateOnly` / `formatTimestampIST`. Hours as `96 / 120 hrs` (`formatHours`).
- Files: private files (resume, proof, reports, certificates) are NOT public links. Use `fileService.openPrivateFile(folder, name)` or `saveBlob`. Website images are public (`/public-media/<file>`), the API gives the URL.
- Uploads: build a `FormData` with the field name written in your task card (`file` for resume, report and proof; `logo` for company logo) and call the service function.
- Data rule: EVERY value on screen comes from MongoDB through these service functions. No static arrays, no sample rows. Ids come as `id` or `_id` and lists as `{ items, page, limit, total }` or a plain array: read them with `idOf(row)` and `asItems(data)` from `utils/data.js`. Private file paths such as `/files/resumes/abc.pdf` open with `openByApiPath(path)`. Prove it: change a value in Atlas, reload, the page must change.
- If the backend endpoint is still a stub (501) your page shows the ErrorState: that is correct while waiting. Do not paste fake data into the finished page. Use the test data of the Atlas Data Guide (`aisc_ojt_portal_v2_test`, password `Test@1234`) for your checks.

## 6. Code patterns

**Read data**
```jsx
const { data, loading, error, reload } = useFetch(() => studentService.getMyApplications({ page, limit: 10 }), [page]);
<DataTable columns={columns} rows={data?.items} loading={loading} error={error} onRetry={reload}
  page={data?.page} limit={data?.limit} total={data?.total} onPageChange={setPage} />
```
**Write data**
```jsx
const toast = useToast();
const [saving, setSaving] = useState(false);
const save = async () => {
  setSaving(true);
  try { await studentService.updateMyProfile(form); toast.success("Profile saved"); reload(); }
  catch (err) { toast.error(getErrorMessage(err)); }
  finally { setSaving(false); }
};
<Button loading={saving} onClick={save}>Save</Button>
```
**Form field with error**: `<Input label="Phone" value={form.phone} onChange={...} error={errors.phone} />`. Validate on the client for a good message (same limits as the backend rules), but the server always validates again and its message is shown if it rejects.
**Reject / terminate / suspend**: `<ConfirmDialog needReason danger onConfirm={(reason) => service.fn(id, { reason })} />` (a reason is mandatory, rule R12).
**Page title**: first element is always `<PageHeader title="..." actions={...} />`.
**Status**: `<StatusBadge status={row.status} />`. **Money-free**: no currency in this project.

## 7. Page template (every dashboard page)

`PageHeader` (title left, main action right) > row of `StatCard` (only on dashboards) > `Card` containing `FilterBar` + `DataTable` or a form. One primary button per view. Mobile: tables scroll inside their box; forms are one column below 768px.

## 8. Definition of Done (a page is done only when all are true)

- Works against the real API with real data; no mock data left; no hard-coded text that should come from the API.
- Loading, empty and error (Retry) states exist; buttons disable while saving; field errors are shown.
- Looks right in LIGHT and DARK at 360, 768 and 1366 px; no overlapping or cut text.
- Role and ownership are enforced by the server; the UI only hides what the role cannot do.
- The scenarios and tests listed in your task card pass (S-numbers and TC-numbers of the Blueprint).
- `npm run check:ui` and `npm run build` pass; no browser console errors; no `console.log`.
- Pull Request filled and approved by Faiz.

## 9. Git workflow

Branch `feature/<module>-<page-name>`. Commit message `feat(student): add attendance page`. Small PRs (one to three pages). Before a PR: pull latest `dev`, run `npm run check:ui` and `npm run build`, add two screenshots (light and dark) to the PR. Faiz reviews and merges. If you need a change in a shared file, message Faiz with the exact change; do not edit it yourself.

## 10. Who builds which pages (74 pages)

| Member | Pages | Count |
|---|---|---|
| Faizan | Dashboard, Users, Analytics, Reports, ExportData, Settings, AuditLog, website/WebsiteDashboard, website/PageContent, website/SiteSettings, website/ContactMessages | 11 |
| Junaid | Home, About, Contact, News, NewsDetail, Faq, SuccessStories, Login, Register, VerifyEmail, ForgotPassword, ResetPassword, ChangePassword, Forbidden, NotFound, website/MediaLibrary | 16 |
| Safwan | Dashboard, Profile, BrowseOpportunities, OpportunityDetails, MyApplications, MyOJT, website/SuccessStories, website/PartnerCompanies | 8 |
| Sameer | Attendance, WeeklyDiary, DiaryEntry, Reports, Certificates, Notifications, Settings | 7 |
| Hafsa | ApprovalPending, Dashboard, CompanyProfile, ManageOpportunities, PostOpportunity, EditOpportunity, Applications, ApplicantDetail, SelectedStudents, AttendanceApproval, Evaluation, Certificates, Notifications, Settings | 14 |
| Noziya | Dashboard, Students, Companies, MentorAssignment, Tracking, Announcements, News, Reports, Notifications | 9 |
| Ayesha | Dashboard, AssignedStudents, StudentDetail, DiaryReview, ReportReview, Evaluation, Notifications, website/NewsEvents, website/Faqs | 9 |

Shared: public 7, auth 6, shared 2, Student 13, Company 14, Mentor 7, Coordinator 9, Admin 16 = 74.

## 11. Scenario map (Blueprint worked scenario, steps 0 to 26)

Every step of the demo must work on screen. Owner = who builds the screens of that step.

| Step | Actor | What happens | Screens | Owner |
|---|---|---|---|---|
| 0 | Admin | Sets hours, mentor limit, pass mark; creates Coordinator and Mentor; checks website pages and site settings | admin/Settings, admin/Users, admin/website/WebsiteDashboard, SiteSettings, PageContent | Faizan |
| 1 | Student (Zoya) | Registers | auth/Register | Junaid |
| 2 | Student | Verifies email, logs in, completes profile, uploads resume | auth/VerifyEmail, auth/Login, student/Profile | Junaid, Safwan |
| 3 | Coordinator (Ms. Patil) | Verifies the student | coordinator/Students | Noziya |
| 4 | Company (Mr. Joshi) | Registers company, sees Approval Pending | auth/Register, company/ApprovalPending | Junaid, Hafsa |
| 5 | Coordinator | Approves the company | coordinator/Companies | Noziya |
| 6 | Company | Completes profile, posts opportunity | company/CompanyProfile, company/PostOpportunity, company/ManageOpportunities | Hafsa |
| 7 | Students | Browse, open details, apply | student/BrowseOpportunities, student/OpportunityDetails | Safwan |
| 8 | Company | Reviews applicants, selects one, rejects one | company/Applications, company/ApplicantDetail | Hafsa |
| 9 | Student | Accepts the offer | student/MyApplications | Safwan |
| 10 | Coordinator | Assigns a mentor | coordinator/MentorAssignment | Noziya |
| 11 | Company | Confirms joining (dates, supervisor) | company/SelectedStudents | Hafsa |
| 12 | Student | Daily attendance | student/Attendance (also student/MyOJT by Safwan) | Sameer |
| 13 | Company | Approves or rejects attendance | company/AttendanceApproval | Hafsa |
| 14 | Student | Weekly diary | student/WeeklyDiary, student/DiaryEntry | Sameer |
| 15 | Mentor (Prof. Rahman) | Reviews diary | mentor/DiaryReview | Ayesha |
| 16 | Student | Uploads final report | student/Reports | Sameer |
| 17 | Mentor | Approves report, viva, college marks | mentor/ReportReview, mentor/Evaluation | Ayesha |
| 18 | Company | Submits company evaluation | company/Evaluation | Hafsa |
| 19 | System | Result becomes Ready (coordinator notified) | coordinator/Dashboard, NotificationList | Noziya |
| 20 | Coordinator | Finalises result | coordinator/Tracking (Results tab) | Noziya |
| 21 | Company | Issues certificate | company/Certificates | Hafsa |
| 22 | Student | Downloads certificate | student/Certificates | Sameer |
| 23 | Admin | Analytics, export, announcement | admin/Analytics, admin/ExportData, coordinator/Announcements | Faizan, Noziya |
| 24 | Coordinator | Publishes news | coordinator/News (NewsEventsManager) | Noziya, Ayesha |
| 25 | Admin | Edits Home hero as Draft, then publishes | admin/website/PageContent | Faizan |
| 26 | Visitor, then Admin | Opens Home and News, sends contact form; admin marks it Replied | public/Home, public/News, public/Contact, admin/website/ContactMessages | Junaid, Faizan |

## 12. Cross-testing pairs (both people test the flow together on the real API)

| Flow | Tester A | Tester B |
|---|---|---|
| Apply, select, accept offer | Safwan | Hafsa |
| Offer accepted, assign mentor, confirm joining | Noziya | Hafsa |
| Attendance entry and approval | Sameer | Hafsa |
| Diary, final report, mentor reviews | Sameer | Ayesha |
| Evaluation by both sides, finalise, issue and download certificate | Noziya | Hafsa and Sameer |
| Register, verify, login, change password, admin creates user | Junaid | Faizan |
| Public site shows Published content only; contact form to Admin messages | Junaid | Faizan |
| Coordinator publishes news; Admin sees and edits it | Noziya | Ayesha |
| Success story consent and partner hidden for suspended company | Safwan | Hafsa (suspends and approves the company) and Noziya |

## 13. Work plan (frontend)

| When | Goal | Who |
|---|---|---|
| Day 0 | Faiz merges the foundation, Faizan checks `/design` in light and dark, team announcement | Faiz, Faizan |
| Day 1 | Everyone: setup, read this guide and own task card, build page 1. Junaid: auth pages first (everybody needs login). | All |
| Day 2-6 | Own pages in the order of the task card. Must items first, Should items later. One small PR per page group. | All |
| Day 7-8 | Connect with the real backend, fix errors, cross-test pairs (section 12), website flows S50 to S67 | Pairs + Faiz |
| Day 9-12 | Responsive check (360 / 768 / 1366), light / dark check, `/design` comparison, TC-U01 to TC-U08, bug fixing, final UAT steps 0 to 26 | Everybody |

Risk note: if the team is behind on Day 6, build the Should items last (Faizan: Analytics, Reports, ExportData, AuditLog, Website Dashboard; Junaid: MediaLibrary; Safwan: stories and partners pages; Ayesha: FAQs). The portal and the public website still work without them.

## 14. Common mistakes (rejected in review)

- Copying a colour from the mockup picture. Use the class names.
- Using `bg-white`, `text-black`, `text-gray-500`, `border-gray-200`: use `bg-surface`, `text-heading`, `text-muted`, `border-line`.
- Making a page that only looks good in light mode. Toggle the theme and check.
- A new table, card or badge component for one page.
- Different paddings or heights for the header or sidebar in one module.
- Calling `axios.get(...)` or `fetch(...)` inside a page.
- Hard-coded sample companies, students or dates in a finished page.
- Typing role strings (`"Student"`) or URLs (`"/student/dashboard"`) instead of `ROLES` and `PATHS`.
- Showing a raw error object. Always `getErrorMessage(err)`.
- Forgetting the empty state and the Retry button.
- Putting secrets or the MongoDB URI in the frontend or in an AI chat.
