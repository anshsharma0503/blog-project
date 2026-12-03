const { isObjectIdOrHexString } = require("mongoose");
const { verifyToken, cookieOptions } = require("../services/auth");

function checkForAuthenticationCookie(req, res, next) {
    const token = req.cookies.token;
    if (!token) return next();

    try {
        const user = verifyToken(token);
        if (isObjectIdOrHexString(user?._id) && typeof user.fullName === "string") {
            req.user = user;
        }
    } catch {
        res.clearCookie("token", cookieOptions);
    }

    next();
}

function requireLogin(req, res, next) {
    if (!req.user) return res.redirect("/user/login");
    next();
}

module.exports = { checkForAuthenticationCookie, requireLogin };
