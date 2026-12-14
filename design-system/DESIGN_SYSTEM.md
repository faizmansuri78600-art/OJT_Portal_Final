# AISC OJT Portal - Design System v2.0 (Tailwind CSS + Light / Dark)

Source of truth for the look of EVERY page in EVERY module (Public, Auth, Student, Company, Mentor, Coordinator, Admin).
v2 = v1 colours and components from `reference/homepage-mockup.jpg`, now built with **Tailwind CSS** and with a **light and a dark theme**.

> **For AI assistants:** read this file fully before creating or editing ANY UI. Use only the classes and components listed here.
> Do not invent colours, fonts, shadows, radii or sizes. If something is missing, ask the team leader (Faiz) to extend the design system.

## 0. The five rules that keep all modules identical

1. **Semantic colours only.** Write `bg-surface text-heading border-line`, never `bg-white text-gray-900` or a hex value. Semantic classes switch by themselves between light and dark.
2. **Never write `dark:`** in a page or component. If your page looks wrong in dark mode, you used a wrong class, not a missing `dark:`.
3. **Same shell for every role.** Sidebar 256px, topbar 64px, footer 48px. Only the menu items and the page content differ. Roles never get their own colours.
4. **Reuse `components/common`.** One Button, Card, StatCard, DataTable, StatusBadge, Modal, Field... No copies.
5. **Run `npm run check:ui` and `npm run build` before every Pull Request.** `check:ui` fails on hex colours, default Tailwind palette classes, `dark:`, inline colours, emoji, raw `fetch/axios` in pages, and `dangerouslySetInnerHTML`.

## 1. Visual character

Professional, trustworthy, academic-tech. Deep navy surfaces + bright blue actions + one cyan accent, on a very light ice-blue page (light theme) or a deep navy page (dark theme).
Rounded, soft shadows, generous spacing, pill buttons, gradient navy cards. Calm and clean, never noisy.

## 2. Files

| File | What it does |
|---|---|
| `frontend/tailwind.config.js` | Colours (semantic + brand), fixed layout sizes, radius, shadows, fonts. Default Tailwind colours are REMOVED. |
| `frontend/src/styles/tokens.css` | Light and dark values (CSS variables). The only file with hex / rgb numbers. |
| `frontend/src/styles/index.css` | Tailwind + component classes (`.btn`, `.card`, `.input`, `.badge`, `.table`, `.nav-item` ...). |
| `frontend/src/constants/statusColors.js` | Status text to badge tone. |
| `frontend/src/components/common/*` | Shared React components (section 7). |
| `frontend/src/components/layout/*` | Sidebar, topbars, navbar, footers, theme toggle. Faiz only. |
| `frontend/src/pages/design/DesignGallery.jsx` | Open `/design` in development to see every component in both themes. |
| `design-system/reference/homepage-mockup.jpg` | Visual reference for the public home page. Style reference only. |

## 3. Colour classes

### 3.1 Semantic (theme aware). Use these.

| Class (bg- / text- / border-) | Light value | Dark value | Use |
|---|---|---|---|
| `page` | `#EAF4FE` | `#061428` | Page background |
| `surface` | `#FBFDFF` | `#0D2142` | Cards, topbar, modals, tables |
| `surface-alt` | `#F4FAFF` | `#112A52` | Feature cards, row hover, subtle blocks |
| `line` | `#D6E8FA` | `#1E3A66` | Borders, dividers (`border-line`) |
| `heading` | `#081035` | `#F2F7FF` | Headings, strong text (`text-heading`) |
| `body` | `#334E73` | `#C5D6EF` | Normal text (`text-body`) |
| `muted` | `#53698A` | `#93AACC` | Captions, hints, table headers (min 12px) |
| `link` | `#0B5FD0` | `#6DB3FF` | Links, active tab text |
| `primary` / `primary-fg` | `#0B5FD0` / white | `#1A6FE0` / white | Primary button |
| `band` | `#ABDEFB` | `#112A52` | Testimonial band |
| `input` | white | `#091A36` | Input background |
| `sidebar` | `#001B46` | `#030B1A` | Sidebar background |
| `success / warning / danger / info / accent / neutral` + `-bg / -text / -dot` | tone colours | tone colours | Badges, alerts (use `StatusBadge`) |

### 3.2 Fixed brand colours (same in both themes)

Only for the navy public bands, hero, portal cards, stats band, footer and logos: `navy-950/900/850/800/700/600`, `brand-700/600/500`, `cyan-300/400`, `ice-50..400`, `on-dark` (`#BFD7F5`), plus gradients `bg-portal-card`, `bg-stats`, `bg-footer`, `bg-hero`.
Inside the dashboard shell, cards, tables and forms use semantic classes ONLY.

## 4. Approved text + background pairs (contrast checked, WCAG AA = 4.5)

| Surface | heading | body | muted | link |
|---|---|---|---|---|
| Light `page` | 16.6 | 7.6 | 5.0 | 5.3 |
| Light `surface` | 18.1 | 8.3 | 5.5 | 5.8 |
| Light `surface-alt` | 17.6 | 8.1 | 5.3 | 5.6 |
| Light `band` | 12.8 | 5.9 | **do not use** (3.9) | **do not use** (4.1) |
| Dark `page` | 17.1 | 12.5 | 7.8 | 8.4 |
| Dark `surface` | 14.9 | 10.8 | 6.7 | 7.3 |
| Dark `surface-alt` / `band` | 13.2 | 9.6 | 6.0 | 6.5 |

Other pairs: white on `primary` 5.9 (light) / 4.8 (dark); navy-950 text on `cyan-300` 12.5; sidebar text on sidebar 11.4 / 13.4; white on navy-800 12.9; status badge text on its badge 6.4 to 8.5 in both themes.

Forbidden: cyan text on light surfaces; white text on `ice-*`; `text-muted` or `text-link` on `band` in light mode; any grey lighter than `text-muted`; text on photos without the navy overlay; more than one cyan element per view; coloured text you invented.

## 5. Typography

| Role | Class | Notes |
|---|---|---|
| Hero H1 (public Home only) | `font-display text-display` | Playfair Display 800, highlighted words `text-cyan-400` |
| Page title H1 | `<h1>` or `text-h1` | Inter 32px / 700 (use `PageHeader`) |
| Section title H2 | `text-h2` | 24px / 800 |
| Card title H3 | `text-h3` | 18px / 700 |
| Body | default | 16px / 400, line-height 1.55 |
| Small, buttons, nav, table | `text-sm font-semibold` | 14px |
| Caption, badges | `text-caption` | 12px / 600 (never smaller) |
| Numbers in stat cards | handled by `StatCard` | 28px / 800 |

## 6. Layout (FIXED sizes: never change them in a page)

| Part | Size | Tailwind |
|---|---|---|
| Dashboard sidebar | width 256px | `w-sidebar`, content offset `lg:pl-sidebar` |
| Dashboard topbar | height 64px | `h-topbar` |
| Dashboard footer | height 48px | `h-footer` |
| Public top bar | height 44px | `h-pub-topbar` |
| Public navbar | height 72px | `h-navbar` |
| Buttons / inputs | height 44px (34px small) | `h-control` / `h-control-sm` |
| Container (public) | max 1200px, padding 20px | `container-page` |
| Dashboard content | padding 20px (`p-5`), on `bg-page` | inside `DashboardShell` |

**Dashboard shell** (all five roles, built once in `components/layout/DashboardShell.jsx`): fixed navy sidebar (logo row 64px, menu from `routes/navConfig.js`, active item uses `bg-portal-card`) | topbar (portal name, theme toggle, notification bell, user menu) | content | footer. Below 1024px the sidebar becomes a drawer opened from the topbar.
**Public shell**: top bar 44px, navbar 72px (navy-800 in both themes), page, 4-column footer (navy gradient). **Auth shell**: navbar, centred card (max 448px), footer.
**Page structure inside content:** `PageHeader` > stat cards row (`grid gap-5 sm:grid-cols-2 xl:grid-cols-4`) > main `Card` with `DataTable` or form.
Responsive: test at 360, 768, 1366 px. Tables scroll inside `.table-wrap`. Tap targets >= 44px.

## 7. Components (import from `components/common`)

| Component | Use |
|---|---|
| `Button` (`variant`: primary, secondary, danger, ghost; accent / primary-dark / outline only on navy bands), `IconButton` (aria-label required) | Every button. Verb first: "Apply Now", "Submit Diary". |
| `Card`, `StatCard`, `PageHeader` | Page building blocks |
| `StatusBadge status="Under Review"` | EVERY status. Never colour a status by hand. |
| `Input`, `Select`, `Textarea`, `Checkbox`, `Field` | Forms. Label above, error text below, `required` shows a star. |
| `DataTable` (+ `Pagination`, `FilterBar`, `SearchInput`) | EVERY table. Has loading / empty / error / pagination built in. |
| `DataState`, `Loader`, `EmptyState`, `ErrorState` | The three states of every data block (error has Retry). |
| `Modal`, `ConfirmDialog` (`needReason` for rejects, terminate, suspend) | Dialogs. |
| `Tabs`, `ProgressBar`, `ProgressRing`, `Timeline`, `Avatar` | Misc. |
| `useToast()` -> `toast.success / error / warning / info` | Feedback after an action. |
| `PlainTextView` | The ONLY way to show website text (plain text, no HTML). |
| `NotificationList` | The Notifications page of every role. |

## 8. Status colours

`StatusBadge` reads `constants/statusColors.js`. Tones: **success** (Approved, Verified, Open, Completed, Finalized, Issued, Present, Active, Published, Replied, Offer Accepted), **warning** (Pending, Under Review, Changes Requested, Half Day, PendingEmail, Late), **danger** (Rejected, Terminated, Absent, Revoked, Suspended, Expired), **info** (Applied, Assigned, Submitted, Ready, New), **accent** (Selected, Ongoing), **neutral** (Draft, Closed, Withdrawn, Offer Declined, Cancelled, Not Ready, Archived, Read). Text stays Title Case as stored.

## 9. Icons, imagery

Icons: `lucide-react` only, outline, sizes 16 / 20 / 24 / 32. No emoji, no other icon library. Photos: real college and people only, with the navy overlay when text sits on them. The logo lives in ONE file (`components/layout/Logo.jsx`).

## 10. Content rules

Friendly, short, action-led. Fixed names: Student Portal, Company Portal, Faculty Mentor Portal, OJT Coordinator Portal, HOD / Admin Portal. Dates: `DD Mon YYYY` in IST through `utils/formatDate.js`. Hours: `96 / 120 hrs`. Never hard-code companies, people, announcements, news or website text: it comes from the API (blueprint M12, WM1).

## 11. Dark mode: how it works

`ThemeProvider` sets `data-theme="light|dark"` on `<html>` and saves it in `localStorage`. `index.html` sets it before React loads (no flash). `tokens.css` redefines the CSS variables for dark. Because every semantic class reads a variable, nothing else changes. The navy bands (public topbar / navbar / hero / stats / footer, sidebar) stay navy in both themes; dark page backgrounds are darker than the sidebar on purpose so cards still read as raised.
Test every page in BOTH themes before a PR.

## 12. Accessibility

Visible focus ring on every interactive element (built in). Icon-only buttons need `aria-label`. Colour is never the only signal (badges contain text). Respect `prefers-reduced-motion` (built in). Hover motion is only `-translate-y-px/0.5` and shadow, 150-200ms.

## 13. PR checklist for UI

- [ ] `npm run check:ui` and `npm run build` pass.
- [ ] Looked at the page in light AND dark, at 360 / 768 / 1366 px.
- [ ] Only shared components; no new copy of Card / Table / Badge / Modal.
- [ ] Loading, empty and error states exist; no mock data; no hard-coded text from the API.
- [ ] Status colours only through `StatusBadge`; icons only from `lucide-react`.
- [ ] Same shell as other modules; no module-specific colours or sizes.
