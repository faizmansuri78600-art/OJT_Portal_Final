// PASTE into backend/src/routes/company.routes.js, replacing the stubs for these 6 paths.
// (authenticate, authorize, ROLES are already imported there from Step 1.)

const companyOjt = require("../controllers/companyOjt.controller");
const companyEvaluation = require("../controllers/companyEvaluation.controller");

// #13
router.get("/company/ojt", authenticate, authorize(ROLES.COMPANY), companyOjt.list);

// #14
router.patch("/company/ojt/:id/confirm-joining", authenticate, authorize(ROLES.COMPANY), companyOjt.confirmJoining);

// #15
router.post(
  "/company/ojt/:id/request-termination",
  authenticate,
  authorize(ROLES.COMPANY),
  companyOjt.requestTermination
);

// #16
router.get("/company/evaluations/:ojtId", authenticate, authorize(ROLES.COMPANY), companyEvaluation.getOne);

// #17
router.put("/company/evaluations/:ojtId", authenticate, authorize(ROLES.COMPANY), companyEvaluation.saveDraft);

// #18
router.post("/company/evaluations/:ojtId/submit", authenticate, authorize(ROLES.COMPANY), companyEvaluation.submit);
