const router = require("express").Router();
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { ROLES } = require("../constants/roles");
const v = require("../validators/coordinator.validator");
const dashboard = require("../controllers/coordinatorDashboard.controller");
const students = require("../controllers/coordinatorStudents.controller");
const studentVerify = require("../controllers/coordinatorStudentVerify.controller");
const companies = require("../controllers/coordinatorCompanies.controller");
const companyDecision = require("../controllers/coordinatorCompanyDecision.controller");
const pending = require("../controllers/coordinatorPendingAssignments.controller");
const mentors = require("../controllers/coordinatorMentors.controller");
const mentorAssignment = require("../controllers/coordinatorMentorAssignment.controller");
const tracking = require("../controllers/coordinatorTracking.controller");
const ojtUpdate = require("../controllers/coordinatorOjtUpdate.controller");
const results = require("../controllers/coordinatorResults.controller");
const reports = require("../controllers/coordinatorReports.controller");

// OWNER: Noziya  (Coordinator)
// Middleware order: authenticate -> authorize -> validate (check) -> controller.
const coordinator = [authenticate, authorize(ROLES.COORDINATOR)];

router.get("/coordinator/dashboard", ...coordinator, v.noInput, dashboard.getDashboard);

router.get("/coordinator/students", ...coordinator, v.studentListQuery, students.listStudents);
router.patch("/coordinator/students/:id/verify", ...coordinator, v.studentVerifyInput, studentVerify.verifyStudent);

router.get("/coordinator/companies", ...coordinator, v.companyListQuery, companies.listCompanies);
router.patch("/coordinator/companies/:id/decision", ...coordinator, v.companyDecisionInput, companyDecision.decide);

router.get("/coordinator/pending-assignments", ...coordinator, v.pagedQuery, pending.listPendingAssignments);
router.get("/coordinator/mentors", ...coordinator, v.noInput, mentors.listMentors);
router.post("/coordinator/mentor-assignments", ...coordinator, v.assignMentorInput, mentorAssignment.assign);
router.patch("/coordinator/mentor-assignments/:ojtId", ...coordinator, v.reassignMentorInput, mentorAssignment.reassign);

router.get("/coordinator/ojt", ...coordinator, v.ojtListQuery, tracking.listOjt);
router.patch("/coordinator/ojt/:id", ...coordinator, v.ojtUpdateInput, ojtUpdate.update);
router.get("/coordinator/termination-requests", ...coordinator, v.terminationRequestsQuery, tracking.listTerminationRequests);

router.get("/coordinator/results", ...coordinator, v.resultsListQuery, results.listResults);
router.post("/coordinator/results/:ojtId/finalize", ...coordinator, v.finalizeResultInput, results.finalizeResult);

router.get("/coordinator/reports", ...coordinator, v.reportsQuery, reports.getReport);

module.exports = router;
