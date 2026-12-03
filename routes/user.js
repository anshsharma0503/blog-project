const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const user = require("../controllers/user");

const router = Router();
const limitAuth = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: "Too many attempts. Please try again in 15 minutes.",
});

router.get("/login", user.showLogin);
router.get("/signup", user.showSignup);
router.post("/signup", limitAuth, user.signup);
router.post("/signin", limitAuth, user.signin);
router.post("/logout", user.logout);

module.exports = router;
