// Edit backend/src/routes/mentor.routes.js. Do not replace the whole file.

// 1. Add these two lines near the top:
const report = require("../controllers/mentor-report.controller");
const { reviewInput: reportReviewInput } = require("../validators/mentor-report.validator");

// 2. Keep path, authenticate and authorize. Replace only the stub handler:
//    GET   reports route             ->  noInput, report.list
//    PATCH reports/:id/review route  ->  reportReviewInput, report.review
