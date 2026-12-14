const router = require("express").Router();

router.use("/", require("./auth.routes"));
router.use("/", require("./notifications.routes"));
router.use("/", require("./files.routes"));
router.use("/", require("./admin.routes"));
router.use("/", require("./admin-website.routes"));
router.use("/", require("./admin-website-media.routes"));
router.use("/", require("./admin-website-stories.routes"));
router.use("/", require("./admin-website-partners.routes"));
router.use("/", require("./website-content.routes"));
router.use("/", require("./public.routes"));
router.use("/", require("./student.routes"));
router.use("/", require("./student-activity.routes"));
router.use("/", require("./company.routes"));
router.use("/", require("./coordinator.routes"));
router.use("/", require("./mentor.routes"));
router.use("/", require("./announcements.routes"));

module.exports = router;
