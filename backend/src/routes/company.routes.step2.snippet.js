// PASTE into backend/src/routes/company.routes.js, replacing the stubs for these 5 paths.
// (authenticate, authorize, ROLES are already imported there from Step 1.)

const opportunity = require("../controllers/opportunity.controller");

// #5
router.get("/company/opportunities", authenticate, authorize(ROLES.COMPANY), opportunity.listMine);

// #6
router.post("/opportunities", authenticate, authorize(ROLES.COMPANY), opportunity.create);

// #7
router.put("/opportunities/:id", authenticate, authorize(ROLES.COMPANY), opportunity.update);

// #8
router.patch("/opportunities/:id/publish", authenticate, authorize(ROLES.COMPANY), opportunity.publish);

// #9
router.patch("/opportunities/:id/close", authenticate, authorize(ROLES.COMPANY), opportunity.close);
