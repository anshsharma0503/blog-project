const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
const publicUrl = process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL;
const configuredOrigin = publicUrl && new URL(publicUrl).origin;

function requireSameOrigin(req, res, next) {
    if (safeMethods.has(req.method)) return next();

    const origin = req.get("origin");
    const fetchSite = req.get("sec-fetch-site");
    if (origin) {
        const host = req.get("host");
        const allowedOrigin = configuredOrigin || (req.protocol + "://" + host);
        if (origin === allowedOrigin) return next();
        return res.status(403).send("Cross-origin request denied.");
    }

    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
        return res.status(403).send("Cross-origin request denied.");
    }

    next();
}

module.exports = { requireSameOrigin };
