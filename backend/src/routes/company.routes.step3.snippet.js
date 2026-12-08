// PASTE into backend/src/routes/company.routes.js, replacing the stubs for these 3 paths.
// (authenticate, authorize, ROLES are already imported there from Step 1.)

const companyApplication = require("../controllers/companyApplication.controller");

// #10
router.get("/company/applications", authenticate, authorize(ROLES.COMPANY), companyApplication.list);

// #11
router.get("/company/applications/:id", authenticate, authorize(ROLES.COMPANY), companyApplication.detail);

// #12
router.patch(
  "/company/applications/:id/status",
  authenticate,
  authorize(ROLES.COMPANY),
  companyApplication.changeStatus
);
