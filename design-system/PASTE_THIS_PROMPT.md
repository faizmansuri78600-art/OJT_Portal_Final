# Paste this in an AI tool that CANNOT read your repo (Lovable, ChatGPT, Gemini, AI Studio)

You are building UI for the AISC OJT Portal (React 18 + Vite + Tailwind CSS 3 + react-router 6 + lucide-react). Follow these rules exactly.

1. Use ONLY these Tailwind colour classes: bg-page, bg-surface, bg-surface-alt, border-line, text-heading, text-body, text-muted, text-link, bg-primary text-primary-fg, bg-band, bg-input, bg-sidebar, and the tone sets success/warning/danger/info/accent/neutral with -bg / -text / -dot. Fixed brand colours (navy-*, brand-*, cyan-*, ice-*, on-dark) only for navy bands, hero and gradient cards (bg-portal-card).
2. NEVER use default Tailwind colours (bg-blue-500, text-gray-700, bg-white for cards), hex values, inline colour styles, or the `dark:` prefix. The app has a light and a dark theme: semantic classes switch automatically.
3. Fixed sizes: sidebar w-sidebar (256px), topbar h-topbar (64px), footer h-footer (48px), public topbar h-pub-topbar (44px), navbar h-navbar (72px), buttons/inputs h-control (44px). Radius: rounded-sm 8, rounded-md 12, rounded-lg 16, rounded-pill. Cards: `card` class.
4. Use the shared components from components/common: Button, Card, StatCard, PageHeader, StatusBadge, Input, Select, Textarea, DataTable, FilterBar, Modal, ConfirmDialog, Tabs, ProgressBar, ProgressRing, Timeline, DataState/Loader/EmptyState/ErrorState, useToast, PlainTextView. Do not create copies.
5. Page skeleton: <PageHeader title actions /> then stat cards row `grid gap-5 sm:grid-cols-2 xl:grid-cols-4`, then <Card> with <DataTable>. Every data block needs loading, empty and error (with Retry) states.
6. Statuses only through <StatusBadge status="..."/>. Icons only from lucide-react. No emoji. Font: Inter (Playfair Display only for the public hero H1).
7. Pages never call axios/fetch. They import functions from src/services/*.js (they return the `data` part of { success, data, message, code }) and use the hook useFetch(fn, deps). Show errors with getErrorMessage(err) and useToast().
8. Website text is plain text: render with <PlainTextView />. Never dangerouslySetInnerHTML. Never hard-code sample data.
9. Colours of the palette are in design-system/COLOR_PALETTE.md; the full rules in design-system/DESIGN_SYSTEM.md.
