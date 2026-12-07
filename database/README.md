# database/

`atlas-data/` holds the 20 JSON files (Extended JSON, 291 documents) of the Atlas Data Guide (`docs/04_Atlas_Data_Guide.pdf`).

- Import in Atlas: Collection > Add Data > Import JSON (insert order = file number).
- Or from the backend: `npm run db:reset-test` (drops and re-imports; REFUSES any database whose name does not end with `_test`).
- Test password for every user: `Test@1234` (test databases only, never production).
- After the data is in: `npm run db:indexes`, then the validators of the guide (Part 3.3).
- Use one test database per member, for example `aisc_ojt_portal_v2_safwan_test`, so tests do not collide.
