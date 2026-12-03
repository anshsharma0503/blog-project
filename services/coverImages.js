const cloudinary = require("cloudinary").v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

function uploadCover(buffer) {
    return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream({
            folder: "blogapp_covers",
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
            timeout: 15000,
        }, (error, result) => {
            if (error) return reject(error);
            resolve({ coverImageURL: result.secure_url, coverImagePublicId: result.public_id });
        }).end(buffer);
    });
}

async function deleteCover(publicId) {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true, timeout: 15000 });
    } catch (error) {
        console.error("Cover cleanup failed:", publicId, error.http_code ?? error.name);
    }
}

module.exports = { uploadCover, deleteCover };
