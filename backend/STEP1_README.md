# Step 1: Student profile + resume (Safwan)

Endpoints: GET /api/students/me, PUT /api/students/me, POST /api/students/me/resume

## Kaise lagana hai
1. Zip ko repo ke root (OJT_Portal_Final-main) me extract karo. `backend/` folder merge ho jayega.
2. Sirf ek existing file badlegi: `backend/src/routes/student.routes.js`
   (3 routes ab real hain, baaki 7 stubs jaise the waise hain).
3. 4 nayi files: validators/studentProfile.validator.js, services/studentProfile.service.js,
   controllers/studentProfile.controller.js, tests/studentProfile.test.js
4. Naya package install nahi karna (joi, multer pehle se package.json me hain).

## Run
```
cd backend
npm run dev                      # server start clean
npm test -- studentProfile       # .env me MONGODB_URI ka database name *_test hona chahiye
npm run db:reset-test            # test ke baad data wapas reset
```

## Postman me resume upload
POST /api/students/me/resume, Body = form-data, key name **file** (type File), PDF ya DOCX, max 5 MB.
Login abhi Junaid ka todo hai, isliye Postman ke liye token chahiye to tests ki tarah generateToken se banao,
ya Junaid ka login merge hone ka wait karo.

## Repo ke hisaab se jo maine follow kiya
- Models: `const { Student, User } = require("../models")` (models/index.js named exports)
- ApiError, asyncHandler, utils/response `ok`, middleware `validate`, `authenticate`, `authorize`, `upload("resume")`
- resume disk path DB me `uploads/resumes/<random>.pdf` (seed data jaisa). Client ko sirf `/files/resumes/<name>` milta hai.
- Multer ke size/field errors ab 413/400 aate hain (warna errorHandler 500 deta).

## Decisions (Faiz se confirm karo)
- rollNumber kabhi change nahi hota (400).
- department Verified hone ke baad locked (403 FIELD_LOCKED).
- GET response me `missingProfileFields`: name, department, year, cgpa, phone, skills, resumeUrl. Step 2 (apply) isi list se S10/S11 check karega.
- Resume bytes check hote hain: .pdf = "%PDF", .docx = zip header. Exe ko .pdf rename karne par bhi 400.
- Purana resume file replace par disk se delete ho jata hai.

## Done checklist
- [ ] npm run dev clean start
- [ ] npm test -- studentProfile pass
- [ ] Postman: 3 endpoints success + 401 + 403
- [ ] No console.log / commented code
- [ ] Commit: feat(student): add profile and resume endpoints
