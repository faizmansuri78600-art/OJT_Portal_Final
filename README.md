# AISC OJT Portal (MERN)

On-the-Job Training portal for Abeda Inamdar Senior College, Dept. of BCA Science.
React (Vite) + Node/Express + MongoDB Atlas (Mongoose).

## For every team member (start here)
1. Clone the repo and open `AI_START_HERE.md`.
2. Read your module file in `AI_CONTEXT/modules/<yourname>.md` and your task list in `docs/02_Task1_Backend_Assignment.pdf`.
3. Install and run:
```
npm run install:all
cd backend && cp .env.example .env     # fill MONGODB_URI (test database) and JWT_SECRET
cd ../frontend && cp .env.example .env
npm run dev:backend                    # http://localhost:5000/api/health
npm run dev:frontend                   # http://localhost:5173
```
4. Build your AI context (one file you paste into your AI chat):
```
npm run ai -- <yourname>            # faizan | junaid | safwan | sameer | hafsa | noziya | ayesha
npm run ai -- <yourname> --min      # smaller file for free AI plans
npm run ai -- <yourname> --frontend # frontend context (later)
```
   The file is written to `ai-context/<yourname>.md`. Copy its content into a new AI chat, then give ONE task at a time (prompts: `docs/03_AI_Prompts_for_Members.pdf`).
5. Work on a branch `feature/<module>-<name>`, open a Pull Request, wait for review. Never push to `main` or `dev` directly.

## Database
Use the TEST database `aisc_ojt_portal_v2_test` while developing (data and test logins in `database/` and `docs/04_Atlas_Data_Guide.pdf`). Never commit `.env`.

## Documents (`docs/`)
01 Project Blueprint (full flows, rules, scenarios, tests) | 02 Task 1 backend assignment per member | 03 AI prompts | 04 Atlas data guide.
