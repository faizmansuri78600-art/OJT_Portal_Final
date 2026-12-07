# Backend (Node.js + Express + MongoDB Atlas)

```
cd backend
npm install
cp .env.example .env      # then fill MONGODB_URI and JWT_SECRET (never commit .env)
npm run dev               # http://localhost:5000/api/health
npm test                  # health + 401 + 404 tests
npm run db:indexes        # once, after the data is in Atlas
npm run db:reset-test     # ONLY for a *_test database
```

- Structure: `src/{config,constants,middleware,models,routes,controllers,services,validators,jobs,utils}`.
- Every route file under `src/routes/` is already created with the final path, role and OWNER comment. Replace `todo(...)` with your controller.
- Foundation helpers already exist: `authenticate` (sets req.user, req.profile, req.profileId, req.companyId), `authorize`, `validate`, `nextId`, `notify`, `ApiError`, `response`, `upload`, `dates`.
- Read `AI_START_HERE.md` and `AI_CONTEXT/` at the repository root before coding.
