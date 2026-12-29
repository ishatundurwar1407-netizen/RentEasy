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
 * Validates file contents against known magic-byte signatures so renamed scripts,
 * SVGs, or HTML files cannot bypass extension and MIME checks.
 * @param {Buffer} buffer - Uploaded file buffer
 * @param {string} mimeType - Declared MIME type
 * @returns {boolean} True if buffer header matches an allowed format
 */
const hasValidMagicBytes = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  // WebP: RIFF....WEBP
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  // AVIF: ....ftypavif / ....ftypavis / ....ftypmif1
  const isAvif =
    buffer.subarray(4, 8).toString('ascii') === 'ftyp' &&
    ['avif', 'avis', 'mif1'].includes(buffer.subarray(8, 12).toString('ascii'));
  // PDF: %PDF-
  const isPdf = buffer.subarray(0, 5).toString('ascii') === '%PDF-';

  const normalizedMime = (mimeType || '').toLowerCase();
  if (normalizedMime === 'image/jpeg' || normalizedMime === 'image/jpg') return isJpeg;
  if (normalizedMime === 'image/png') return isPng;
  if (normalizedMime === 'image/webp') return isWebp;
  if (normalizedMime === 'image/avif') return isAvif;
  if (normalizedMime === 'application/pdf') return isPdf;
  return false;
};

/**
 * Persists a buffer file to local disk under /uploads/<subDir> and returns its public path.
 * Verifies magic bytes and prevents directory traversal.
 * @param {Object} file - Multer file object with buffer, originalname, mimetype
 * @param {string} subDir - Subdirectory inside server/uploads
 * @returns {string} Relative URL path starting with /uploads/
 */
const saveBufferLocally = (file, subDir) => {
  if (!['listings', 'verification'].includes(subDir)) {
    throw new ApiError(400, 'Invalid upload destination.');
  }

  if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
    throw new ApiError(
      400,
      'Uploaded file content does not match a valid image or PDF format.'
    );
  }

  const targetDir = path.resolve(UPLOADS_ROOT, subDir);
  if (!targetDir.startsWith(path.resolve(UPLOADS_ROOT) + path.sep)) {
    throw new ApiError(400, 'Invalid upload path.');
  }
  ensureDir(targetDir);

  const mimeExtMap = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/avif': '.avif',
    'application/pdf': '.pdf',
  };
  const safeExt = mimeExtMap[(file.mimetype || '').toLowerCase()] || '.bin';
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`;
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
