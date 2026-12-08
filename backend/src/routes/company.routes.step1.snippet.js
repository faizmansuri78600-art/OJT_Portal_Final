// PASTE into backend/src/routes/company.routes.js, replacing the stubs for these 3 paths.
// Adjust the require paths / export style to match the starter if they differ.

const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { upload } = require("../middleware/upload");
const { ROLES } = require("../constants/roles");
const profile = require("../controllers/companyProfile.controller");

// #2
router.get("/companies/me", authenticate, authorize(ROLES.COMPANY), profile.getMe);

// #3  (multipart: optional "logo" file + text fields)
router.put(
  "/companies/me",
  authenticate,
  authorize(ROLES.COMPANY),
  upload("logo"),
  profile.updateMe
);

// #4
router.get(
  "/companies/me/coordinators",
  authenticate,
  authorize(ROLES.COMPANY),
  profile.getColleagues
);
