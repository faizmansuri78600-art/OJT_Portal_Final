# AISC OJT Portal - rules for AI assistants

**Before writing or changing ANY UI code, read `design-system/DESIGN_SYSTEM.md`, `design-system/COLOR_PALETTE.md` and `docs/frontend/00_COMMON_READ_FIRST.md`.**
If the person gives you a member name, also read `docs/frontend/members/<name>.md` (the task card of that member: pages, components, API functions, order of work).
Visual reference: `design-system/reference/homepage-mockup.jpg`. Live component list: run the frontend and open `/design`.

## Hard rules (the design must look identical in every module, in light AND dark theme)
1. Tailwind CSS only. Use the SEMANTIC colour classes (`bg-page`, `bg-surface`, `bg-surface-alt`, `border-line`, `text-heading`, `text-body`, `text-muted`, `text-link`, `bg-primary text-primary-fg`, tone classes). Default Tailwind colours do not exist. No hex, no rgb, no inline colour styles.
2. NEVER use the `dark:` prefix. The theme switches by itself through CSS variables (`data-theme` on `<html>`).
3. Fixed layout sizes: sidebar `w-sidebar` 256px, topbar `h-topbar` 64px, dashboard footer `h-footer` 48px, public topbar `h-pub-topbar` 44px, navbar `h-navbar` 72px, controls `h-control` 44px. All five roles use the same `DashboardShell`. Never add per-role colours or sizes.
4. Reuse `frontend/src/components/common` (Button, Card, StatCard, PageHeader, StatusBadge, Input, Select, Textarea, DataTable, FilterBar, Modal, ConfirmDialog, Tabs, ProgressBar, ProgressRing, Timeline, DataState, useToast, PlainTextView, NotificationList). Never create a second copy. Shared files in `components/common`, `components/layout`, `tailwind.config.js`, `styles/*` change only through Faiz.
5. Statuses ONLY through `<StatusBadge status="..."/>`. Icons ONLY from `lucide-react`. No emoji. Fonts: Inter (Playfair Display for the public hero H1 only).
6. Pages never call `axios` or `fetch`. They use functions from `frontend/src/services/*.js` (one function per endpoint already exists) and the hooks `useFetch` / `usePagination`. URLs come from `routes/paths.js`. Every data block has loading, empty and error (Retry) states. No mock data, no hard-coded companies / people / news / website text.
7. Website text is plain text: render it with `<PlainTextView />`. `dangerouslySetInnerHTML` is banned.
8. Only touch the files of your own pages (see your task card). Replace the placeholder in your page file; do not rename routes or files.
9. Before finishing: run `npm run check:ui` and `npm run build` in `frontend/`, look at the page in light and dark mode at 360 / 768 / 1366 px.
10. Never print passwords, tokens or request bodies (`console.log` is banned).
