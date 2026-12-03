const jwt = require("jsonwebtoken");

const sessionDuration = 24 * 60 * 60;
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
};

function createTokenForUser(user) {
    return jwt.sign({
        _id: user._id.toString(),
        fullName: user.fullName,
    }, process.env.SECRET, { expiresIn: sessionDuration, algorithm: "HS256" });
}

function verifyToken(token) {
    return jwt.verify(token, process.env.SECRET, { algorithms: ["HS256"] });
}

module.exports = { createTokenForUser, verifyToken, cookieOptions, sessionDuration };
