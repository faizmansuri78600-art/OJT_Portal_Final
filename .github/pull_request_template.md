## What does this PR do?
(module, endpoint or page)

## Checklist (all must be ticked)
- [ ] Only my module's files changed (shared files only if approved by Faiz)
- [ ] `authenticate` + `authorize` + ownership check on every route
- [ ] Rules and scenarios of this feature are implemented (list S-numbers): 
- [ ] Transaction used where the module file says so
- [ ] `notify()` called where a status changes
- [ ] Tests added: 401, 403, foreign record, invalid body, success
- [ ] Backend starts without errors and `npm test` passes / frontend `npm run build` passes
- [ ] No `.env`, secrets, console.log, commented code, mock data
- [ ] Imports use exact file name case

## How I tested
(Postman / tests / screenshots)
