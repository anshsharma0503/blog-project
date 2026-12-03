const { Router } = require("express");
const blog = require("../controllers/blog");
const { requireLogin } = require("../middlewares/authentication");
const parseCoverImage = require("../middlewares/multer");

const router = Router();

router.get("/", blog.list);
router.get("/blog/new", requireLogin, blog.showCreate);
router.get("/blog/view/:id", blog.view);
router.post("/blog/create", requireLogin, parseCoverImage, blog.create);
router.get("/blog/edit/:id", requireLogin, blog.loadOwnedBlog, blog.showEdit);
router.post("/blog/edit/:id", requireLogin, blog.loadOwnedBlog, parseCoverImage, blog.update);
router.post("/blog/delete/:id", requireLogin, blog.loadOwnedBlog, blog.remove);

module.exports = router;
