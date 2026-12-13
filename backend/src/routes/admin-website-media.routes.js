const router = require("express").Router();
const Joi = require("joi");
const { authenticate } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { ROLES } = require("../constants/roles");
const { uploadPublic } = require("../config/multerPublic");
const c = require("../controllers/website-media.controller");
const { mediaIdParam, uploadBody } = require("../validators/website-media.validator");

// OWNER: Junaid  (website media library, Administrator only). Files go to public-media/ only (R23).
const adminOnly = [authenticate, authorize(ROLES.ADMIN)];

router.post("/admin/website/media", ...adminOnly, uploadPublic, validate(uploadBody), c.upload);                     // W23
router.get("/admin/website/media", ...adminOnly, validate(Joi.object({}), "query"), c.list);                        // W24
router.delete("/admin/website/media/:id", ...adminOnly, validate(mediaIdParam, "params"), c.remove);                // W25

module.exports = router;
