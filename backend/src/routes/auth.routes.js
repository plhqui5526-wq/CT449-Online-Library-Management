const { Router } = require("express");
const { login, logout, me, register } = require("../controllers/auth.controller.js");

const router = Router();
router.get("/me", me);
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

module.exports = router;
