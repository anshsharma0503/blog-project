const { isObjectIdOrHexString } = require("mongoose");
const Blog = require("../models/blog");
const Comment = require("../models/comment");

function readContent(body) {
    return typeof body?.content === "string" ? body.content.trim() : "";
}

async function create(req, res) {
    const { blogId } = req.body ?? {};
    if (!isObjectIdOrHexString(blogId)) return res.status(400).send("Invalid blog ID.");

    const content = readContent(req.body);
    if (!content || content.length > 2000) return res.status(400).send("Write between 1 and 2,000 characters.");

    if (!await Blog.exists({ _id: blogId })) return res.status(404).render("404");
    const comment = await Comment.create({ blogId, content, createdBy: req.user._id });
    if (!await Blog.exists({ _id: blogId })) {
        await comment.deleteOne();
        return res.status(404).render("404");
    }

    res.redirect("/blog/view/" + blogId);
}

async function loadOwnedComment(req, res, next) {
    const { id } = req.params;
    if (!isObjectIdOrHexString(id)) return res.status(400).send("Invalid comment ID.");

    const comment = await Comment.findById(id);
    if (!comment) return res.status(404).render("404");
    if (!comment.createdBy?.equals(req.user._id)) return res.status(403).send("You do not own this comment.");

    req.comment = comment;
    next();
}

async function update(req, res) {
    const content = readContent(req.body);
    if (!content || content.length > 2000) return res.status(400).send("Write between 1 and 2,000 characters.");

    const comment = await Comment.findOneAndUpdate(
        { _id: req.comment._id, createdBy: req.user._id },
        { content },
        { runValidators: true }
    );
    if (!comment) return res.status(404).render("404");
    res.redirect("/blog/view/" + comment.blogId);
}

async function remove(req, res) {
    await req.comment.deleteOne();
    res.redirect("/blog/view/" + req.comment.blogId);
}

module.exports = { create, loadOwnedComment, update, remove };
