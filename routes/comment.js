const { Router } = require("express");
const comment = require("../controllers/comment");
const { requireLogin } = require("../middlewares/authentication");

const router = Router();

router.post("/create", requireLogin, comment.create);
router.post("/edit/:id", requireLogin, comment.loadOwnedComment, comment.update);
router.post("/delete/:id", requireLogin, comment.loadOwnedComment, comment.remove);

module.exports = router;
