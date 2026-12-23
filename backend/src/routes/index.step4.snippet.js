// Step 4: agar Faizan ke routes/index.js me ye 2 lines pehle se NAHI hain, to "announcements" wali line ke neeche add karo.
router.use("/", require("./admin-website-stories.routes"));
router.use("/", require("./admin-website-partners.routes"));
