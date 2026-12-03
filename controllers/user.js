const bcrypt = require("bcrypt");
const User = require("../models/user");
const { createTokenForUser, cookieOptions, sessionDuration } = require("../services/auth");

const dummyPasswordHash = bcrypt.hashSync("unused password", 10);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function showLogin(req, res) {
    if (req.user) return res.redirect("/");
    res.render("login", { error: null, email: "" });
}

function showSignup(req, res) {
    if (req.user) return res.redirect("/");
    res.render("signup", { error: null, email: "", fullName: "" });
}

async function signup(req, res) {
    const { fullName: inputName, email: inputEmail, password } = req.body ?? {};
    const fullName = typeof inputName === "string" ? inputName.trim() : "";
    const email = typeof inputEmail === "string" ? inputEmail.trim().toLowerCase() : "";
    const renderError = (status, error) => res.status(status).render("signup", { error, fullName, email });

    if (fullName.length < 2) return renderError(400, "Enter a name with at least 2 characters.");
    if (!emailPattern.test(email)) return renderError(400, "Enter a valid email address.");
    if (typeof password !== "string" || password.length < 6 || Buffer.byteLength(password) > 72) {
        return renderError(400, "Use at least 6 characters and at most 72 bytes for your password.");
    }

    try {
        await User.create({ fullName, email, password });
    } catch (error) {
        if (error.code === 11000) return renderError(409, "This email is already registered. Try signing in.");
        throw error;
    }
    res.redirect("/user/login");
}

async function signin(req, res) {
    const { email: inputEmail, password } = req.body ?? {};
    const email = typeof inputEmail === "string" ? inputEmail.trim().toLowerCase() : "";

    if (!email || typeof password !== "string" || !password) {
        return res.status(400).render("login", { error: "Enter your email and password.", email });
    }

    const user = await User.findOne({ email }).select("+password");
    const matches = user
        ? await user.comparePassword(password)
        : await bcrypt.compare(password, dummyPasswordHash);

    if (!user || !matches) {
        return res.status(401).render("login", { error: "Invalid email or password.", email });
    }

    res.cookie("token", createTokenForUser(user), { ...cookieOptions, maxAge: sessionDuration * 1000 });
    res.redirect("/");
}

function logout(req, res) {
    res.clearCookie("token", cookieOptions);
    res.redirect("/");
}

module.exports = { showLogin, showSignup, signup, signin, logout };
