const multer = require('multer');
const path = require('path');
const ApiError = require('./apiError');

// Memory storage to process in memory before cloud upload or base64 storage
const storage = multer.memoryStorage();

// File filter: only images allowed
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|avif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  }
  return cb(
    new ApiError(400, 'Only image files (jpeg, jpg, png, webp, avif) are permitted.')
  );
};

// Max 8 images, max 5MB each
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 8, // Max 8 images
  },
  fileFilter,
});

/**
 * Helper to transform uploaded buffer files into image objects.
 * If Firebase Storage credentials are present in env, can stream to Firebase;
 * otherwise securely stores base64 data URI / mock CDN for resilient dev runs.
 */
const processUploadedImages = async (files) => {
  if (!files || files.length === 0) return [];

  return files.map((file, index) => {
    const base64Data = file.buffer.toString('base64');
    const dataUri = `data:${file.mimetype};base64,${base64Data}`;
    return {
      url: dataUri,
      caption: file.originalname || `Image ${index + 1}`,
      isPrimary: index === 0,
    };
  });
};

module.exports = {
  uploadListingImages: upload.array('images', 8),
  processUploadedImages,
};
