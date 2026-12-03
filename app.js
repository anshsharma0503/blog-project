require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("node:path");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const connectDb = require("./config/db");
const userRoutes = require("./routes/user");
const blogRoutes = require("./routes/blog");
const commentRoutes = require("./routes/comment");
const { checkForAuthenticationCookie } = require("./middlewares/authentication");
const { requireSameOrigin } = require("./middlewares/requireSameOrigin");

const app = express();
app.disable("x-powered-by");
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

if (process.env.TRUST_PROXY_HOPS) {
    const hops = Number(process.env.TRUST_PROXY_HOPS);
    if (!Number.isSafeInteger(hops) || hops < 0) {
        throw new Error("TRUST_PROXY_HOPS must be a non-negative integer");
    }
    app.set("trust proxy", hops);
}

app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("X-Frame-Options", "DENY");
    res.set("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
});

app.use(express.static(path.join(__dirname, "public")));
app.get("/healthz", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503);
});

app.use(requireSameOrigin);
app.use(express.json({ limit: "512kb", inflate: false }));
app.use(express.urlencoded({ extended: false, limit: "512kb", inflate: false }));
app.use(cookieParser());
app.use(checkForAuthenticationCookie);
app.use((req, res, next) => {
    res.locals.user = req.user;
    res.set("Cache-Control", "private, no-store");
    next();
});

app.use("/user", userRoutes);
app.use("/comment", commentRoutes);
app.use("/", blogRoutes);

app.use((req, res) => res.status(404).render("404"));
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error.status >= 400 && error.status < 500) {
        const message = error.expose ? error.message : "Invalid request.";
        return res.status(error.status).send(message);
    }

    console.error("Request failed:", error.name, error.code ?? "");
    res.status(500).send("Something went wrong. Please try again.");
});

async function startServer() {
    const required = ["MONGO_URI", "SECRET", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
    const missing = required.filter((name) => !process.env[name]?.trim());
    if (missing.length) throw new Error("Missing environment variables: " + missing.join(", "));
    if (process.env.NODE_ENV === "production" && Buffer.byteLength(process.env.SECRET) < 32) {
        throw new Error("SECRET must be at least 32 bytes in production");
    }

    const port = Number(process.env.PORT || 8000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("PORT must be an integer between 1 and 65535");
    }

    await connectDb();
    const server = app.listen(port, "0.0.0.0", () => {
        console.log("Server listening on port " + port);
    });

    server.on("error", async (error) => {
        console.error("Server could not listen:", error.code ?? error.name);
        process.exitCode = 1;
        await mongoose.disconnect();
    });

    function shutdown() {
        const timeout = setTimeout(() => process.exit(1), 10000);
        timeout.unref();
        server.close(async () => {
            await mongoose.disconnect();
            clearTimeout(timeout);
        });
    }

    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
}

if (require.main === module) {
    startServer().catch(async (error) => {
        console.error("Startup failed:", error.message);
        process.exitCode = 1;
        await mongoose.disconnect();
    });
}

module.exports = app;
