const AmbassadorApplication = require('../models/AmbassadorApplication');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');

const ALLOWED_YEARS = ['FE', 'SE', 'TE', 'BE', 'PG', 'Other'];

/**
 * @desc    Submit a Student Ambassador program application
 * @route   POST /api/v1/ambassador/apply
 * @access  Public (links authenticated user when token is present)
 */
const applyAmbassador = asyncHandler(async (req, res, next) => {
  const {
    name,
    email,
    phone,
    college = 'MIT Academy of Engineering (MITAOE), Alandi',
    year,
    branch,
    area = 'Alandi',
    motivation,
    socialHandle = '',
  } = req.body;

  if (!name || name.trim().length < 2) {
    return next(new ApiError(400, 'Please enter your full name.'));
  }
  if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return next(new ApiError(400, 'Please provide a valid email address.'));
  }
  if (!phone || phone.trim().length < 10) {
    return next(new ApiError(400, 'Please provide a valid phone / WhatsApp number.'));
  }
  if (!year || !ALLOWED_YEARS.includes(year)) {
    return next(new ApiError(400, 'Please select your year of study.'));
  }
  if (!branch || branch.trim().length < 2) {
    return next(new ApiError(400, 'Please enter your branch / department.'));
  }
  if (!motivation || motivation.trim().length < 20) {
    return next(new ApiError(400, 'Please tell us why you want to join (at least 20 characters).'));
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await AmbassadorApplication.findOne({
    email: normalizedEmail,
    status: { $in: ['pending', 'approved'] },
  });

  if (existing) {
    return next(
      new ApiError(
        409,
        existing.status === 'approved'
          ? 'This email is already an approved RentEasy Campus Ambassador.'
          : 'An application with this email is already under review.'
      )
    );
  }

  const application = await AmbassadorApplication.create({
    user: req.user ? req.user._id : null,
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    college: college.trim(),
    year,
    branch: branch.trim(),
    area: (area || 'Alandi').trim(),
    motivation: motivation.trim(),
    socialHandle: String(socialHandle || '').trim(),
  });

  return ApiResponse.created(
    res,
    { application },
    'Application submitted! Our campus team will reach out within 3–5 business days.'
  );
});

/**
 * @desc    Get current user's ambassador application status
 * @route   GET /api/v1/ambassador/me
 * @access  Private
 */
const getMyApplication = asyncHandler(async (req, res) => {
  const application = await AmbassadorApplication.findOne({
    $or: [{ user: req.user._id }, { email: req.user.email }],
  })
    .sort({ createdAt: -1 })
    .lean();

  return ApiResponse.success(
    res,
    { application, isAmbassador: Boolean(req.user.isAmbassador) },
    'Ambassador status retrieved.'
  );
});

module.exports = {
  applyAmbassador,
  getMyApplication,
};
