# Frontend (React + Vite)

```
cd frontend
npm install
cp .env.example .env     # VITE_API_URL only
npm run dev              # http://localhost:5173
npm run build            # must pass on a clean clone (also on Linux: exact file name case)
```

- Every page already exists as a placeholder in `src/pages/<role>/` with an OWNER comment and its route in `src/routes/AppRoutes.jsx`.
- Design system is NOT final yet: do not style pages until `styles/tokens.css` and `components/common/` are filled.
- Pages never call axios directly. Add one function per API call in `src/services/<module>Service.js`.
- Read `AI_START_HERE.md` and `AI_CONTEXT/` at the repository root before coding.
