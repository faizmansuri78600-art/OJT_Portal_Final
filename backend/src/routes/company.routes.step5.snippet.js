// PASTE into backend/src/routes/company.routes.js, replacing the stubs for these 2 paths.
// (authenticate, authorize, ROLES are already imported there from Step 1.)

const companyCertificate = require("../controllers/companyCertificate.controller");
const companyDashboard = require("../controllers/companyDashboard.controller");

// #1
router.get("/company/dashboard", authenticate, authorize(ROLES.COMPANY), companyDashboard.getDashboard);

// #19
router.post(
  "/company/certificates/:ojtId/issue",
  authenticate,
  authorize(ROLES.COMPANY),
  companyCertificate.issue
);
