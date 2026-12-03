const multer = require("multer");

const imageTypes = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, fieldSize: 1024 * 1024 },
    fileFilter(req, file, callback) {
        if (!imageTypes.has(file.mimetype)) {
            const error = new Error("Choose a JPEG, PNG, GIF, or WebP image.");
            error.status = 415;
            return callback(error);
        }
        callback(null, true);
    },
}).single("coverImage");

function parseCoverImage(req, res, next) {
    upload(req, res, (error) => {
        if (error) {
            req.coverUploadError = error.code === "LIMIT_FILE_SIZE"
                ? { status: 413, message: "The cover image must be 5 MB or smaller." }
                : { status: error.status || 400, message: error.status ? error.message : "Upload one image and check the size of the form fields." };
        }
        next();
    });
}

module.exports = parseCoverImage;
