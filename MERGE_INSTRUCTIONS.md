# How to merge the frontend foundation (Faiz only, once)

This zip is an OVERLAY: its folders match the repo root (`frontend/`, `design-system/`, `docs/`, `scripts/`, `AI_CONTEXT/`). Unzip it over the repo root and replace files when asked.

```
git checkout dev && git pull
git checkout -b feature/frontend-foundation
# unzip aisc-frontend-foundation.zip into the repo root (overwrite)
# delete the two obsolete files:
git rm frontend/src/styles/global.css
cd frontend && npm install        # installs tailwindcss, postcss, autoprefixer, lucide-react (lockfile included)
npm run check:ui && npm run build
cd .. && npm run dev:frontend     # open http://localhost:5173/design  (toggle light / dark)
git add -A && git commit -m "feat(frontend): design system v2, tailwind, light/dark, shell, shared components, services"
git push -u origin feature/frontend-foundation   # open the PR, merge to dev, then tell the team
```

What changes in your repo
- NEW: `design-system/`, `docs/frontend/` (common guide, 7 task cards as .md and as personal PDFs, overview PDF), `scripts/make-ai-context.js` (adds frontend mode), `AI_CONTEXT/05_FRONTEND.md` (updated), root `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.cursor/rules`, `.github/copilot-instructions.md` (AI tools read these automatically), `frontend/scripts/check-ui.mjs`.
- REPLACED: `frontend/package.json` (+ lockfile), `index.html`, `src/main.jsx`, `src/App.jsx`, `src/styles/tokens.css`, `src/routes/*`, `src/layouts/*`, `src/services/*` (141 endpoint functions), `src/components/common/*`, `src/context/AuthContext.jsx`, `src/utils/formatDate.js`, `src/constants/statuses.js`, root `package.json` (two new scripts: `check:ui`, `ai:frontend`).
- NEW pages (placeholders with OWNER comment): 14 website pages (public News, NewsDetail, Faq, SuccessStories; coordinator News; 9 admin/website pages). Existing page placeholders are kept.
- Members: after the merge each member runs `git pull`, `npm run install:all`, then `npm run ai -- <name> --frontend` to generate their AI context file (it includes the design system, the common guide and their task card).

Check list after merge
- [ ] `/design` looks right in light and dark.
- [ ] Log in with a test account of each role: the sidebar, topbar and footer have the same size and colours for all five.
- [ ] The public pages show the navbar and footer even when the backend is stopped.
- [ ] Replace the temporary logo in `frontend/src/components/layout/Logo.jsx` with the real AISC logo.
