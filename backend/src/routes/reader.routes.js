const { Router } = require("express");
const { profile, saveProfile } = require("../controllers/reader.controller.js");
const { cancel, createRequest, readerActivity } = require("../controllers/borrowing.controller.js");

const router = Router();
router.get("/profile", profile);
router.put("/profile", saveProfile);
router.get("/activity", readerActivity);
router.post("/requests", createRequest);
router.post("/requests/:id/cancel", cancel);

module.exports = router;
