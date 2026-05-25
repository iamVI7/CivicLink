const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");


// ─────────────────────────────────────────
// Configure Cloudinary
// ─────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});


// ─────────────────────────────────────────
// Cloudinary Storage with Optimization
// ─────────────────────────────────────────
const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: "civiclink/issues",

    allowed_formats: ["jpg", "jpeg", "png", "webp"],

    transformation: [
      {
        width: 1280,
        height: 1280,
        crop: "limit"
      },
      {
        quality: "auto:good"
      },
      {
        fetch_format: "auto"
      }
    ]
  })
});


// ─────────────────────────────────────────
// Multer Setup
// ─────────────────────────────────────────
const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max upload
  },

  fileFilter: (req, file, cb) => {

    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const ext = allowedTypes.test(file.originalname.toLowerCase());

    if (!ext) {
      return cb(new Error("Only image files are allowed"), false);
    }

    cb(null, true);
  }
});


// ─────────────────────────────────────────
// Export Upload Middleware
// ─────────────────────────────────────────
module.exports = upload;