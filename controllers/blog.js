const { isObjectIdOrHexString } = require("mongoose");
const Blog = require("../models/blog");
const Comment = require("../models/comment");
const { uploadCover, deleteCover } = require("../services/coverImages");

async function list(req, res) {
    const requestedPage = Number(req.query.page);
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const pageSize = 12;
    const offset = (page - 1) * pageSize;
    if (!Number.isSafeInteger(offset)) return res.status(400).send("Invalid page number.");

    const blogs = await Blog.find({})
        .populate("createdBy", "fullName")
        .sort({ createdAt: -1, _id: -1 })
        .skip(offset)
        .limit(pageSize + 1)
        .lean();

    const hasNextPage = blogs.length > pageSize;
    if (hasNextPage) blogs.pop();
    if (page > 1 && !blogs.length) return res.status(404).render("404");
    res.render("home", { blogs, page, hasNextPage });
}

function showCreate(req, res) {
    res.render("createBlog", { blog: {}, error: null });
}

async function view(req, res) {
    const { id } = req.params;
    if (!isObjectIdOrHexString(id)) return res.status(400).send("Invalid blog ID.");

    const blog = await Blog.findById(id).populate("createdBy", "fullName").lean();
    if (!blog) return res.status(404).render("404");

    const comments = await Comment.find({ blogId: id })
        .populate("createdBy", "fullName")
        .sort({ createdAt: -1 })
        .lean();
    res.render("blog", { blog, comments });
}

async function loadOwnedBlog(req, res, next) {
    const { id } = req.params;
    if (!isObjectIdOrHexString(id)) return res.status(400).send("Invalid blog ID.");

    const blog = await Blog.findById(id);
    if (!blog) return res.status(404).render("404");
    if (!blog.createdBy?.equals(req.user._id)) return res.status(403).send("You do not own this post.");

    req.blog = blog;
    next();
}

function showEdit(req, res) {
    res.render("editBlog", { blog: req.blog, error: null });
}

async function saveBlog(req, res, blog, template, redirectTo) {
    const { title, body } = req.body ?? {};
    if (typeof title === "string") blog.title = title;
    if (typeof body === "string") blog.body = body;

    const renderError = (status, error) => res.status(status).render(template, { blog, error });
    if (req.coverUploadError) return renderError(req.coverUploadError.status, req.coverUploadError.message);
    if (typeof title !== "string" || !title.trim() || typeof body !== "string" || !body.trim()) {
        return renderError(400, "Enter a title and content.");
    }
    if (blog.title.length < 3 || blog.title.length > 200) {
        return renderError(400, "Use between 3 and 200 characters for the title.");
    }
    if (blog.body.length < 10) return renderError(400, "Write at least 10 characters of content.");

    const previousCover = blog.coverImagePublicId;
    let newCover;
    if (req.file) {
        try {
            newCover = await uploadCover(req.file.buffer);
        } catch (error) {
            if (error.http_code === 400) {
                return renderError(422, "Cloudinary could not read the cover image. Try a different file.");
            }
            console.error("Cover upload failed:", error.http_code ?? error.name);
            return renderError(502, "Image upload failed. Please try again.");
        }
        blog.set(newCover);
    }

    try {
        await blog.save();
    } catch (error) {
        const conflict = error.name === "VersionError" || error.name === "DocumentNotFoundError";
        if (conflict || error.name === "ValidationError") {
            await deleteCover(newCover?.coverImagePublicId);
        }
        if (conflict) {
            return res.status(409).send("This post has changed. Reload it before trying again.");
        }
        throw error;
    }

    if (newCover) await deleteCover(previousCover);
    res.redirect(redirectTo);
}

function create(req, res) {
    return saveBlog(req, res, new Blog({ createdBy: req.user._id }), "createBlog", "/");
}

function update(req, res) {
    return saveBlog(req, res, req.blog, "editBlog", "/blog/view/" + req.blog._id);
}

async function remove(req, res) {
    const blogId = req.blog._id;
    const deleted = await Blog.findOneAndDelete({ _id: blogId, createdBy: req.user._id });
    await Comment.deleteMany({ blogId });
    await deleteCover(deleted?.coverImagePublicId);
    res.redirect("/");
}

module.exports = { list, showCreate, view, loadOwnedBlog, showEdit, create, update, remove };
