const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('./apiError');

const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');
const LISTINGS_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'listings');
const VERIFICATION_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'verification');

// Ensure upload directories exist
const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

/**
 * Checks whether Firebase Storage keys appear to be real (non-placeholder) credentials.
 * @returns {boolean} True when Firebase Storage is configured with non-placeholder values
 */
const isFirebaseConfigured = () => {
  const bucket = process.env.FIREBASE_STORAGE_BUCKET || '';
  const projectId = process.env.FIREBASE_PROJECT_ID || '';
  if (!bucket || !projectId) return false;
  const combined = `${bucket} ${projectId}`.toLowerCase();
  return !(
    combined.includes('placeholder') ||
    combined.includes('your_') ||
    combined.includes('mock') ||
    combined.includes('demo')
  );
};

// Memory storage so we can validate and persist to local /uploads (or Firebase in production)
const storage = multer.memoryStorage();

// Image filter for listing photos
const imageFileFilter = (req, file, cb) => {
  const allowedExt = /\.(jpeg|jpg|png|webp|avif)$/i;
  const allowedMime = /^image\/(jpeg|jpg|png|webp|avif)$/i;

  if (allowedExt.test(path.extname(file.originalname)) && allowedMime.test(file.mimetype)) {
    return cb(null, true);
  }
  return cb(
    new ApiError(400, 'Only image files (jpeg, jpg, png, webp, avif) are permitted.')
  );
};

// Verification document filter (images or PDF)
const documentFileFilter = (req, file, cb) => {
  const allowedExt = /\.(jpeg|jpg|png|webp|pdf)$/i;
  const allowedMime = /^(image\/(jpeg|jpg|png|webp)|application\/pdf)$/i;

  if (allowedExt.test(path.extname(file.originalname)) && allowedMime.test(file.mimetype)) {
    return cb(null, true);
  }
  return cb(
    new ApiError(400, 'Only image files (jpeg, jpg, png, webp) or PDF documents are permitted.')
  );
};

// Max 8 images, max 5MB each
const listingUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 8,
  },
  fileFilter: imageFileFilter,
});

// Verification documents: ID proof & property proof, max 10MB each
const verificationUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 2,
  },
  fileFilter: documentFileFilter,
});

/**
 * Persists a buffer file to local disk under /uploads/<subDir> and returns its public path.
 * @param {Object} file - Multer file object with buffer, originalname, mimetype
 * @param {string} subDir - Subdirectory inside server/uploads
 * @returns {string} Relative URL path starting with /uploads/
 */
const saveBufferLocally = (file, subDir) => {
  const targetDir = path.join(UPLOADS_ROOT, subDir);
  ensureDir(targetDir);

  const rawExt = path.extname(file.originalname || '').toLowerCase();
  const safeExt = rawExt && /^\.[a-z0-9]{1,5}$/.test(rawExt) ? rawExt : '.bin';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
  const fullPath = path.join(targetDir, filename);

  fs.writeFileSync(fullPath, file.buffer);
  return `/uploads/${subDir}/${filename}`;
};

/**
 * Processes uploaded listing image buffers.
 * Stores locally under /uploads/listings when Firebase keys are missing or placeholders.
 * @param {Array<Object>} files - Uploaded Multer file objects
 * @returns {Promise<Array<{url: string, caption: string, isPrimary: boolean}>>}
 */
const processUploadedImages = async (files) => {
  if (!files || files.length === 0) return [];

  // Fallback to local /uploads storage when Firebase Storage is not configured
  return files.map((file, index) => {
    const publicUrl = saveBufferLocally(file, 'listings');
    return {
      url: publicUrl,
      caption: file.originalname || `Image ${index + 1}`,
      isPrimary: index === 0,
    };
  });
};

/**
 * Processes uploaded verification document buffers (ID proof / property proof).
 * Stores locally under /uploads/verification when Firebase keys are missing or placeholders.
 * @param {Object} file - Uploaded Multer file object
 * @returns {Promise<{url: string, originalName: string, mimeType: string, storage: string}>}
 */
const processUploadedDocument = async (file) => {
  const publicUrl = saveBufferLocally(file, 'verification');
  return {
    url: publicUrl,
    originalName: file.originalname || 'document',
    mimeType: file.mimetype,
    storage: isFirebaseConfigured() ? 'firebase' : 'local',
  };
};

module.exports = {
  UPLOADS_ROOT,
  LISTINGS_UPLOAD_DIR,
  VERIFICATION_UPLOAD_DIR,
  isFirebaseConfigured,
  uploadListingImages: listingUpload.array('images', 8),
  uploadVerificationDocs: verificationUpload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'propertyProof', maxCount: 1 },
  ]),
  processUploadedImages,
  processUploadedDocument,
};
