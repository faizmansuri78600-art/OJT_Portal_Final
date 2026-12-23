const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const c = require("../controllers/files.controller");

// OWNER: Junaid  (Files)
// Private file serving. The service checks that the user owns the record or is allowed to see it:
//   resumes:      student owner, company that has an application from the student, assigned mentor, coordinator, admin
//   proofs/logos: own company, coordinator, admin (an Approved company's logo is open to every logged-in user)
//   reports/diary: student owner, assigned mentor, coordinator, admin
//   certificates: see certificate.service getDownload
router.get("/files/:folder/:name", authenticate, c.getFile);

module.exports = router;
