# Frontend task card: Junaid

> Paste this file TOGETHER WITH: (1) the GitHub zip of the repo, (2) `design-system/COLOR_PALETTE.md`, (3) `design-system/DESIGN_SYSTEM.md`, (4) `design-system/reference/homepage-mockup.jpg`, (5) `docs/frontend/00_COMMON_READ_FIRST.md`. Then say: 'Context loaded? Start with page 1.'

**Role:** Team member. Owns the public website (7 pages), the auth pages (6), the shared error pages (2) and the Media Library admin page.  
**Reviewer:** Faiz  
**Pages:** 16  
**Priority note:** The public pages are the face of the project: check them at 360 / 768 / 1366 px and in dark mode.

## 0. THE DATA RULE (most important)

Every piece of data on screen must come from MongoDB through the backend API, using the service functions of `src/services/`. Never write static or sample data in a page. Never invent a field name: use the names in the 'Data contract' of each page. If a field you need is missing in the real JSON, tell Faiz / the backend owner; do not hard-code it. Prove it with the 5 checks at the end of every page (change a value in Atlas, reload, the page must change).

Backend status legend: WIRED = route works and the JSON shape was read from the backend code. CODE = backend code exists but the route is not connected in this zip yet. NONE = backend not built yet (use the Blueprint contract and confirm in Postman). Ids: some endpoints return `id`, others `_id`: always use `idOf(row)`; lists may be `{items,page,limit,total}` or a plain array: use `asItems(data)` (both in `utils/data.js`).

## 1. Pages summary

| # | Page | Route | Backend status |
|---|---|---|---|
| 1 | `pages/public/Home.jsx` | `/` | NONE |
| 2 | `pages/public/About.jsx` | `/about` | NONE |
| 3 | `pages/public/Contact.jsx` | `/contact` | NONE |
| 4 | `pages/public/News.jsx` | `/news` | NONE |
| 5 | `pages/public/NewsDetail.jsx` | `/news/:id` | NONE |
| 6 | `pages/public/Faq.jsx` | `/faq` | NONE |
| 7 | `pages/public/SuccessStories.jsx` | `/success-stories` | NONE |
| 8 | `pages/auth/Login.jsx` | `/login` | NONE |
| 9 | `pages/auth/Register.jsx` | `/register` | NONE |
| 10 | `pages/auth/VerifyEmail.jsx` | `/verify-email/:token` | NONE |
| 11 | `pages/auth/ForgotPassword.jsx` | `/forgot-password` | NONE |
| 12 | `pages/auth/ResetPassword.jsx` | `/reset-password/:token` | NONE |
| 13 | `pages/auth/ChangePassword.jsx` | `/change-password` | NONE |
| 14 | `pages/shared/Forbidden.jsx` | `/403` | no API |
| 15 | `pages/shared/NotFound.jsx` | `*` | no API |
| 16 | `pages/admin/website/MediaLibrary.jsx` | `/admin/website/media` | NONE |

## 2. Shared files you own or build

- components/public/* (new: FeatureCard, JourneyStepper, PortalCard, StatsBand, TestimonialBand, Accordion)
- components/website/MediaPicker.jsx (real version: contract { label, value, onChange } unchanged)
- hooks/usePublicContent.js (new: thin wrapper over useFetch that returns { data, loading, error, retry })

## 3. Service files you use (every function already exists)

- `services/authService.js`
- `services/notificationService.js`
- `services/fileService.js`
- `services/publicService.js`
- `services/websiteService.js (media W23-W25)`

## 4. WHERE TO START

1. Pull dev after Faiz merges the foundation. Run the app and open /design.
2. Build in this order: Login, Register, VerifyEmail, ForgotPassword, ResetPassword, ChangePassword (everybody needs login first), then Forbidden and NotFound, then Home, Contact, About, News, NewsDetail, Faq, SuccessStories, last MediaLibrary + real MediaPicker.
3. Home must be built from the mockup `design-system/reference/homepage-mockup.jpg` but with API data only (section 'Home' below).

## 5. Pages (build in this order)

### 1. Home (public) (`pages/public/Home.jsx`)
- Route: `/` | Scenarios / tests: S50, S65, step 26
- Layout (top to bottom): Hero band | Overview cards | Journey stepper | Portal cards | Stats band | News + partners | Testimonials
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Hero band (navy): serif H1 and sub-line from the `hero` section of GET /public/pages/home; buttons 'Explore Opportunities' (btn-accent, goes to /login) and 'Get Started' (btn-outline, goes to /register).
  - Overview: 6 feature cards (.feature-card) built from the `highlights` section (one card per line).
  - OJT Journey: 8-step stepper (.step-circle, arrow connectors) built from the `process` section.
  - Choose Your Portal: 5 .portal-card (Student, Company, Faculty Mentor, OJT Coordinator, HOD / Admin), each 'Explore' links to /login. Portal names are fixed (design system section 10).
  - Stats band (.stats-band): 4 fixed project facts (120 Training Hours, 5 Stakeholder Roles, Registration to Certification, Centralized Management).
  - Latest News: top 3 items from GET /public/news (title, category badge, date) with 'View All' to /news. Partner strip from GET /public/partners. Testimonial band from GET /public/success-stories (carousel arrows + dots, no autoplay).
  - Every block has loading, error (with Retry) and empty states. API down: header and footer still show (S65), no fake text.
- DATA CONTRACT (where every value comes from):
  - `publicService.getPage('home')` -> { sections: [{ key: 'hero'|'highlights'|'process', title, body, imageUrl }] } (pagecontents.published.sections; media ids already replaced by public URLs). BLUEPRINT contract: confirm real JSON.
  - Hero title = section `hero`.title, sub-line = `hero`.body (first paragraph), image = `hero`.imageUrl. Highlights cards = one card per paragraph of `highlights`.body; journey steps = one step per paragraph of `process`.body.
  - News: `listPublicNews({limit:3})` -> items { id, title, summary, category, eventDate, publishedOn, coverUrl }. Partners: `listPublicPartners()`. Stories: `listPublicStories()` -> { id, studentName, department, batchYear, companyName, quote, photoUrl }.
- Components: PublicLayout (already wraps the page), Card, DataState, StatusBadge, new: FeatureCard, JourneyStepper, PortalCard, StatsBand, TestimonialBand (put in components/public/)
- Service functions: `getPage`, `listPublicNews`, `listPublicPartners`, `listPublicStories`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Editorial text comes ONLY from the API. Static text allowed: portal names, nav labels, stats labels.
  - Use the hook usePublicContent (loading, error, Retry) for every block.
  - No dangerouslySetInnerHTML: render text with <PlainTextView />.
- The AI must NOT:
  - No editorial text in JSX. Allowed static: portal card names, nav labels, stats labels (see task card).
  - API down: header and footer must still render (they do through `PublicLayout`); show ErrorState with Retry in each block, no sample text.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 2. About OJT (`pages/public/About.jsx`)
- Route: `/about` | Scenarios / tests: S50, S65
- Layout (top to bottom): Header band | 2 cards | CTA row
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Page header band with the `intro` section (title, body, optional image).
  - Two cards: `vision` and `department` sections.
  - Call-to-action row: Register as Student / Register as Company (btn-primary / btn-secondary).
- DATA CONTRACT (where every value comes from):
  - `getPage('about')` sections `intro`, `vision`, `department` (title, body, imageUrl).
- Components: Card, PlainTextView, DataState
- Service functions: `getPage`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Images come from media ids converted to public URLs by the API (never a hard-coded URL).
- The AI must NOT:
  - Render body with `PlainTextView`.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 3. Contact (`pages/public/Contact.jsx`)
- Route: `/contact` | Scenarios / tests: S50, S58, S59, S60, step 26
- Layout (top to bottom): 2 columns: info | form
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Left: `intro` and `officeHours` sections plus address, phone, email, map link and social links from GET /public/site.
  - Right: contact form card. Fields: name, email, phone (optional), subject, message with character counter, hidden honeypot input named `website` (visually hidden, aria-hidden, tabIndex -1, must stay empty).
  - Submit shows the thank-you state (success card). Field errors under each input. 429 shows 'Too many requests, try again later'.
- DATA CONTRACT (where every value comes from):
  - `getPage('contact')` sections `intro`, `officeHours`; `getSite()` -> { collegeName, tagline, logoUrl, address, phone, email, mapUrl, socialLinks{facebook,instagram,linkedin,youtube}, footerText }.
- Actions (what each button calls):
  - Submit -> `sendContactMessage({name,email,phone,subject,message,website:''})` -> 201 -> success card. 400 field errors, 429 'Too many requests'. The honeypot field `website` must be hidden and empty.
- Components: Input, Textarea, Button, Card, useToast
- Service functions: `getPage`, `getSite`, `sendContactMessage`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Client validation mirrors R24: name 2-80, email valid, phone 7-15 digits, subject 3-120, message 10-2000.
  - Never log the form body.
- The AI must NOT:
  - Do not echo the message body into logs or toasts.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 4. News and Events (`pages/public/News.jsx`)
- Route: `/news` | Scenarios / tests: S50, S62
- Layout (top to bottom): Tabs | grid | Pagination
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Category tabs: All, News, Event, Notice (Tabs). Grid of news cards (cover image, category badge, title, summary, date; Event shows event date).
  - Pagination (Pagination component). Empty state 'No news yet'.
- DATA CONTRACT (where every value comes from):
  - `listPublicNews({category,page,limit})` -> { items:[{id,title,summary,category,eventDate,publishedOn,coverUrl}], page, limit, total }.
- Components: Tabs, Card, StatusBadge (category uses tone neutral/info), Pagination, DataState
- Service functions: `listPublicNews`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Expired items are never returned by the API, do not filter on the client.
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

### 5. News detail (`pages/public/NewsDetail.jsx`)
- Route: `/news/:id` | Scenarios / tests: S50, S62
- Layout (top to bottom): Back link | cover | title | body
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Back link, cover image, category badge, title, date (and event date), body rendered with <PlainTextView />.
  - 404 from the API shows the friendly 'This news item is not available' state with a link back to /news.
- DATA CONTRACT (where every value comes from):
  - `getPublicNews(id)` -> { id, title, summary, body, category, eventDate, publishedOn, coverUrl }. 404 -> friendly state.
- Components: PlainTextView, ErrorState, Card
- Service functions: `getPublicNews`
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

### 6. FAQ (`pages/public/Faq.jsx`)
- Route: `/faq` | Scenarios / tests: S50
- Layout (top to bottom): Category groups | accordion
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Group by category (General, Student, Company). Accordion list: question as button (aria-expanded), answer as plain text. One open at a time.
- DATA CONTRACT (where every value comes from):
  - `listPublicFaqs()` -> [{ id, question, answer, category, displayOrder }] (already sorted).
- Components: PlainTextView, DataState, new: Accordion (components/public/)
- Service functions: `listPublicFaqs`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - API already sorts by category then displayOrder.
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

### 7. Success Stories (`pages/public/SuccessStories.jsx`)
- Route: `/success-stories` | Scenarios / tests: S50
- Layout (top to bottom): Card grid
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Grid of story cards: round photo (Avatar fallback), student name, department and batch year, company name, quote (plain text).
- DATA CONTRACT (where every value comes from):
  - `listPublicStories()` -> [{ id, studentName, department, batchYear, companyName, quote, photoUrl }].
- Components: Card, Avatar, DataState
- Service functions: `listPublicStories`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - consentConfirmed is never in the response. Do not show it.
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

### 8. Login (`pages/auth/Login.jsx`)
- Route: `/login` | Scenarios / tests: S03, S04, S39, TC-A05, TC-A06
- Layout (top to bottom): Centered card
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Centered card (AuthLayout): email, password (show/hide), 'Forgot password?' link, Login button (loading state), link to Register.
  - Banners: 'Session expired' when ?expired=1; 'Verify your email' with Resend link when the API says the email is not verified; generic 'Invalid email or password' otherwise (never say which part is wrong).
  - After success: if user.mustChangePassword go to /change-password, otherwise to the role dashboard (homePath). If the user came from a protected URL (location.state.from) return there.
- DATA CONTRACT (where every value comes from):
  - No list data. `signIn(email, password)` -> user { id, name, email, role, mustChangePassword } and token.
- Actions (what each button calls):
  - Errors: 401/400 'Invalid email or password' generic; not verified -> message + Resend link; suspended -> message; 429 rate limit.
- Components: Input, Button, Card, useToast
- Service functions: `resendVerification`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - Never console.log the form or the response.
  - Rate limit message (429) shown as plain text.
- The AI must NOT:
  - Never show which field was wrong.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 9. Register (`pages/auth/Register.jsx`)
- Route: `/register` | Scenarios / tests: S01, S02, S48, TC-A01, TC-A02, TC-A11
- Layout (top to bottom): Role choice | form
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Step 1: choose 'Student' or 'Company' (two selectable cards). Role values sent: Student or CompanyCoordinator only.
  - Student form: name, email, roll number, department, year, password + confirm (rule: 8+ chars, letter and number).
  - Company form: company name, address, website, contact person, designation, email, password + confirm, proof document (PDF/JPG/PNG, max 5 MB; FormData field `file`).
  - Success screen: 'Check your email to verify your account' with Resend link. 409 shows 'Email already registered' / 'Roll number already registered' under the field.
- DATA CONTRACT (where every value comes from):
  - Student: `register({role:'Student', name, email, rollNumber, department, year, password})`. Company: `FormData` with `role:'CompanyCoordinator'`, companyName, address fields, website, contact person, designation, email, password and `file` (proof).
- Components: Input, Select, Checkbox, Button, Card
- Service functions: `register`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - Password rule and file rules are checked on the client AND the server.
  - Never send any role except Student or CompanyCoordinator.
- The AI must NOT:
  - Exact field names: read `validators` of the auth routes when they exist; confirm in Postman.
  - Do not create static arrays, sample rows, fake names or lorem text. Every value on screen comes from the API response described above (which reads MongoDB).
  - Do not call axios or fetch. Use only the service functions named for this page.
  - Use only design-system classes and shared components; the page must look right in light AND dark.
- Done when (proof):
  - [ ] Open the browser Network tab: the requests named above appear with an Authorization header and real JSON.
  - [ ] Change one visible value in MongoDB Atlas (Compass), reload the page: the new value must appear.
  - [ ] Stop the backend, reload: ErrorState with a Retry button (no blank page, no old fake data).
  - [ ] Switch light and dark theme; check 360 px and 1366 px widths.
  - [ ] Run `npm run check:ui` and `npm run build`.

### 10. Verify email (`pages/auth/VerifyEmail.jsx`)
- Route: `/verify-email/:token` | Scenarios / tests: S03
- Layout (top to bottom): Status card
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Runs authService.verifyEmail(token) on load. States: verifying (Loader), success (go to Login), expired or invalid (ErrorState with 'Send a new link' form using resendVerification).
- DATA CONTRACT (where every value comes from):
  - `verifyEmail(token)` on mount.
- Components: Loader, ErrorState, Button
- Service functions: `verifyEmail`, `resendVerification`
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

### 11. Forgot password (`pages/auth/ForgotPassword.jsx`)
- Route: `/forgot-password` | Scenarios / tests: S05, TC-A07
- Layout (top to bottom): Form card
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Email form. Always show the same success message 'If this email exists, a reset link has been sent' (no user enumeration).
- DATA CONTRACT (where every value comes from):
  - `forgotPassword({email})`: always the same success message.
- Components: Input, Button, Card
- Service functions: `forgotPassword`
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

### 12. Reset password (`pages/auth/ResetPassword.jsx`)
- Route: `/reset-password/:token` | Scenarios / tests: S06, TC-A07
- Layout (top to bottom): Form card
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - New password + confirm. Expired or used link shows 'Request a new link' with a link to /forgot-password. Success goes to /login.
- DATA CONTRACT (where every value comes from):
  - `resetPassword({token, password})`.
- Components: Input, Button, Card
- Service functions: `resetPassword`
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

### 13. Change password (`pages/auth/ChangePassword.jsx`)
- Route: `/change-password` | Scenarios / tests: TC-A08
- Layout (top to bottom): Form card
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Old password, new password, confirm. When user.mustChangePassword is true this is the ONLY page the user can open (ProtectedRoute redirects here). After success call updateUser({ mustChangePassword:false }) and go to homePath.
- DATA CONTRACT (where every value comes from):
  - `changePassword({oldPassword,newPassword})`; then `updateUser({mustChangePassword:false})`.
- Components: Input, Button, Card, useAuth
- Service functions: `changePassword`
- States: Loading while the form data loads; button `loading` while saving; field errors under each field; toast on success and on failure; keep the typed values when the API rejects.
- Rules:
  - This route is outside the role layouts but requires a logged-in user.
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

### 14. Not authorised (403) (`pages/shared/Forbidden.jsx`)
- Route: `/403` | Scenarios / tests: S40, S55
- Layout (top to bottom): Centered state
- Backend status: **no API**
- What it must show and do:
  - Centered ErrorState style page: 'You do not have access to this page', button back to own dashboard (homePath) or Login.
- DATA CONTRACT (where every value comes from):
  - no API data on this page
- Components: ErrorState, Button
- Service functions: none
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

### 15. Page not found (404) (`pages/shared/NotFound.jsx`)
- Route: `*` | Scenarios / tests: S45
- Layout (top to bottom): Centered state
- Backend status: **no API**
- What it must show and do:
  - Centered 'Page not found' with a button to Home (logged out) or own dashboard (logged in).
- DATA CONTRACT (where every value comes from):
  - no API data on this page
- Components: EmptyState, Button
- Service functions: none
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

### 16. Media Library (`pages/admin/website/MediaLibrary.jsx`)
- Route: `/admin/website/media` | Scenarios / tests: S57, TC-W08
- Layout (top to bottom): Header (Upload) | grid | ConfirmDialog
- Backend status: **NONE** - Backend NOT built yet. Contract taken from the Blueprint data model (check Postman before coding)
- What it must show and do:
  - Header action: Upload image (JPG, PNG, WebP, max 2 MB; client check before upload). Grid of image tiles: thumbnail, alt text (editable text), 'used in' count badge, Delete.
  - Delete is disabled with tooltip when used by a Published item (API returns 409, show its message).
  - Also build components/website/MediaPicker.jsx (modal that lists media and returns a mediaId). Safwan, Ayesha and Faizan use it: keep its props { value, onChange, label } unchanged.
- DATA CONTRACT (where every value comes from):
  - `listMedia(params)` (mediafiles): `id, fileName, mimeType, sizeBytes, altText, usedCount, url (/public-media/<fileName>)`. BLUEPRINT contract.
- Actions (what each button calls):
  - Upload -> `FormData` `file` + `altText` -> `uploadMedia(fd)`; Delete -> `deleteMedia(id)` (409 when used).
- Components: Modal, ConfirmDialog, Card, Button, DataState, MediaPicker (you own it)
- Service functions: `uploadMedia`, `listMedia`, `deleteMedia`
- States: Loading: Loader inside the block. Empty: EmptyState with a helpful sentence. Error: ErrorState with Retry (message from `getErrorMessage(err)`). Saving: button `loading` and disabled. Field errors under the field.
- Rules:
  - Images are shown from /public-media/<fileName> (API gives the URL).
  - Priority: Should (build after the Must items).
- The AI must NOT:
  - Images are shown with the URL the API gives; never build `/public-media/` paths by hand unless the API only returns `fileName`.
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

- 16 pages done in light and dark; Home looks like the mockup structure; API-down test (S65) shows header, footer and Retry.
- TC-W16 (stop backend, open Home) passes.
- Cross-test with Faizan: public site shows Published content only; contact form arrives in Admin messages.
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
