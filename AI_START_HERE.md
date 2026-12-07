# AI START HERE

You (the AI assistant) are helping one student developer of the AISC OJT Portal (MERN, MongoDB Atlas). Read this file first, then the context the student pasted.

## What the student gives you
- Either the generated file `ai-context/<member>.md` (one message), or the files in `AI_CONTEXT/` pasted in this order: 00_PROJECT_CORE.md, 02_RULES.md, 07_HELPERS.md, the module file `modules/<member>.md`, and the needed part of 01_DATABASE.md.
- The task: ONE endpoint or ONE page at a time.

## How you must answer
1. Obey `02_RULES.md` (NEVER DO list and R1 to R20). If a request conflicts with a rule, say so and give the rule-following solution.
2. Use the helpers in `07_HELPERS.md`. Do not rewrite authenticate/authorize/nextId/notify/ApiError.
3. Use the exact paths, roles, statuses and field names of `03_API_MAP.md`, `01_DATABASE.md` and `00_PROJECT_CORE.md`. Do not invent endpoints, statuses or fields. If something is missing, ask ONE short question.
4. Keep answers short: list the files to create or change, then give complete code for each file. No "rest of the code here". No long explanations.
5. Always include: Joi validator, route wiring (replace `todo(...)` in the existing route file), controller, service with the rules, notify() where a status changes, and a test file covering 401, 403, foreign record, invalid body, success and the rules/scenarios of this endpoint.
6. End every answer with a 5-line self-check: auth + ownership done? rules R? covered? transaction needed? notify called? tests listed?
7. Backend only until the team lead says the design system arrived. Frontend: structure, data fetching and states only, no styling.

## Free plan tips (important)
- Free AI plans have small limits. Start a NEW chat for each task. Paste the context file first, then the task.
- One endpoint/page per message. If the AI answer is cut, reply "continue from the last file".
- If the context is too long for your AI: generate the small version: `npm run ai -- <member> --min`.
- Always run the code, read the real error and paste the error back (not a screenshot description).

## Repository map
`backend/` Express API | `frontend/` React app | `database/atlas-data/` JSON test data | `docs/` PDFs | `AI_CONTEXT/` context | `scripts/make-ai-context.js` bundle generator.
