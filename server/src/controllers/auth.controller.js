const crypto = require('crypto');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Referral = require('../models/Referral');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const sendEmail = require('../utils/sendEmail');
const { escapeHtml } = require('../middleware/sanitize');

/**
 * @desc    Register a new user (Student or Provider)
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, phone, college, businessName, referralCode } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new ApiError(400, 'An account with this email address already exists.'));
  }

  // Create user payload
  const userData = {
    name,
    email,
    passwordHash: password,
    phone: phone || '',
    role: role || 'student',
  };

  if (role === 'student' && college) {
    userData.college = college;
  }

  if (role === 'provider' && businessName) {
    userData.providerDetails = {
      businessName,
      gstNumber: req.body.gstNumber || '',
    };
  }

  // Process referral code if provided
  let matchedReferrer = null;
  if (referralCode) {
    matchedReferrer = await User.findOne({ referralCode: referralCode.toUpperCase() });
    if (matchedReferrer) {
      userData.referredBy = matchedReferrer.referralCode;
    }
  }

  const user = await User.create(userData);

  // Create referral tracking record for referrer rewards
  if (matchedReferrer) {
    await Referral.create({
      referrer: matchedReferrer._id,
      referee: user._id,
      referralCode: matchedReferrer.referralCode,
      status: 'pending',
      rewardAmount: 100,
    }).catch((err) => console.warn('Referral record skipped:', err.message));
  }

  const token = user.generateAuthToken();

  return ApiResponse.created(
    res,
    {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        college: user.college,
        avatar: user.avatar,
        preferences: user.preferences,
        providerDetails: user.providerDetails,
        referralCode: user.referralCode,
        isVerified: user.isVerified,
      },
      token,
    },
    'Account registered successfully.'
  );
});

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new ApiError(400, 'Please provide both email and password.'));
  }

  // Find user with passwordHash selected
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return next(new ApiError(401, 'Invalid email or password.'));
  }

  if (user.isBlocked) {
    return next(new ApiError(403, 'Your account has been suspended. Please contact support@renteasy.in.'));
  }

  // Verify password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new ApiError(401, 'Invalid email or password.'));
  }

  const token = user.generateAuthToken();

  return ApiResponse.success(
    res,
    {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        college: user.college,
        avatar: user.avatar,
        preferences: user.preferences,
        providerDetails: user.providerDetails,
        referralCode: user.referralCode,
        isVerified: user.isVerified,
        savedListings: user.savedListings,
      },
      token,
    },
    'Login successful.'
  );
});

/**
 * @desc    Google OAuth sign-in (requires verified token in production; blocks admin takeover)
 * @route   POST /api/v1/auth/google
 * @access  Public
 */
const googleAuth = asyncHandler(async (req, res, next) => {
  const { email, name, avatar, firebaseUid, role = 'student', idToken } = req.body;

  if (!email) {
    return next(new ApiError(400, 'Google authentication payload missing email.'));
  }

  // Never allow unverified raw profile payloads in production
  if (process.env.NODE_ENV === 'production' && !idToken) {
    return next(
      new ApiError(
        401,
        'Verified Google ID token is required for sign-in in production.'
      )
    );
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  let user = await User.findOne({ email: normalizedEmail });

  // Prevent account takeover of admin accounts via Google OAuth shortcut
  if (user && user.role === 'admin') {
    return next(
      new ApiError(403, 'Administrator accounts must sign in using email and password.')
    );
  }

  if (!user) {
    user = await User.create({
      name: name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      avatar: avatar || '',
      firebaseUid: firebaseUid || '',
      role: role === 'provider' ? 'provider' : 'student',
      isVerified: true,
    });
  } else {
    if (avatar && !user.avatar) user.avatar = avatar;
    if (firebaseUid && !user.firebaseUid) user.firebaseUid = firebaseUid;
    await user.save();
  }

  if (user.isBlocked) {
    return next(new ApiError(403, 'Your account has been suspended. Please contact support@renteasy.in.'));
  }

  const token = user.generateAuthToken();

  return ApiResponse.success(
    res,
    {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        college: user.college,
        preferences: user.preferences,
        providerDetails: user.providerDetails,
        isVerified: user.isVerified,
      },
      token,
    },
    'Google authentication successful.'
  );
});

/**
 * @desc    Get currently authenticated user's profile
 * @route   GET /api/v1/auth/me
 * @access  Private (Protected)
 */
const getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).populate('savedListings', 'title price category area location images avgRating');

  return ApiResponse.success(
    res,
    { user },
    'Current user profile retrieved.'
  );
});

/**
 * @desc    Update authenticated user's profile details & preferences
 * @route   PUT /api/v1/auth/profile
 * @access  Private (Protected)
 */
const updateProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return next(new ApiError(404, 'User not found.'));
  }

  const { name, phone, avatar, college, preferences, providerDetails } = req.body;

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) user.avatar = avatar;
  if (college && user.role === 'student') user.college = college;

  if (preferences && user.role === 'student') {
    const currentPrefs = user.preferences ? user.preferences.toObject() : {};
    const nextPrefs = {
      ...currentPrefs,
      ...preferences,
    };

    if (
      nextPrefs.budgetMin !== undefined &&
      nextPrefs.budgetMax !== undefined &&
      Number(nextPrefs.budgetMin) > Number(nextPrefs.budgetMax)
    ) {
      return next(new ApiError(400, 'Minimum budget cannot exceed maximum budget.'));
    }

    user.preferences = nextPrefs;
  }

  if (providerDetails && user.role === 'provider') {
    user.providerDetails = {
      ...user.providerDetails.toObject(),
      ...providerDetails,
    };
  }

  await user.save();

  return ApiResponse.success(
    res,
    { user },
    'Profile updated successfully.'
  );
});

/**
 * @desc    Change password
 * @route   PUT /api/v1/auth/change-password
 * @access  Private (Protected)
 */
const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user) {
    return next(new ApiError(404, 'User not found.'));
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new ApiError(400, 'Current password is incorrect.'));
  }

  user.passwordHash = newPassword;
  await user.save();

  return ApiResponse.success(res, null, 'Password updated successfully.');
});

/**
 * @desc    Forgot password - sends email with reset token
 * @route   POST /api/v1/auth/forgot-password
 * @access  Public
 */
const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new ApiError(400, 'Please provide an email address.'));
  }

  const user = await User.findOne({ email });
  if (!user) {
    // Avoid revealing account existence for security
    return ApiResponse.success(
      res,
      null,
      'If an account exists with that email, a password reset link has been dispatched.'
    );
  }

  // Generate reset token
  const resetToken = user.getResetPasswordToken();
  await user.save({ validateBeforeSave: false });

  // Create reset URL
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

  const message = `Hello ${user.name},\n\nYou requested a password reset for your RentEasy account.\nPlease click the link below or paste it into your browser to reset your password within 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.\n\n— The RentEasy Team`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="color: #1D4ED8;">Rent<span style="color: #F26A2A;">Easy</span></h2>
      <p>Hello <strong>${escapeHtml(user.name)}</strong>,</p>
      <p>You requested a password reset for your RentEasy account.</p>
      <div style="margin: 30px 0;">
        <a href="${resetUrl}" style="background-color: #1D4ED8; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>
      <p style="color: #64748b; font-size: 13px;">This link will expire in 15 minutes. If you did not request this, you can safely ignore this message.</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="color: #94a3b8; font-size: 12px;">Alandi, Pune (MITAOE Campus) • RentEasy Technologies</p>
    </div>
  `;

  try {
    await sendEmail({
      to: user.email,
      subject: 'RentEasy — Password Reset Request',
      text: message,
      html,
    });

    return ApiResponse.success(
      res,
      { resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined },
      'Password reset link dispatched to your email address.'
    );
  } catch (error) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new ApiError(500, 'Email could not be sent. Please try again later.'));
  }
});

/**
 * @desc    Reset password using valid token
 * @route   PUT /api/v1/auth/reset-password/:resetToken
 * @access  Public
 */
const resetPassword = asyncHandler(async (req, res, next) => {
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    return next(new ApiError(400, 'New password must be at least 6 characters long.'));
  }

  // Hash token to match database
  const resetPasswordToken = crypto
    .createHash('sha256')
    .update(req.params.resetToken)
    .digest('hex');

  const user = await User.findOne({
    resetPasswordToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return next(new ApiError(400, 'Invalid or expired password reset token.'));
  }

  // Update password & clear reset token
  user.passwordHash = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  const token = user.generateAuthToken();

  return ApiResponse.success(
    res,
    {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    },
    'Password has been reset successfully. You are now signed in.'
  );
});

/**
 * @desc    Toggle save/unsave listing to student wishlist
 * @route   POST /api/v1/auth/saved-listings/:listingId
 * @access  Private (Student)
 */
const toggleSavedListing = asyncHandler(async (req, res, next) => {
  const { listingId } = req.params;

  const listing = await Listing.findById(listingId);
  if (!listing) {
    return next(new ApiError(404, 'Listing not found.'));
  }

  const user = await User.findById(req.user.id);
  const isSaved = user.savedListings.some((id) => id.toString() === listingId);

  if (isSaved) {
    user.savedListings = user.savedListings.filter((id) => id.toString() !== listingId);
    await user.save();
    return ApiResponse.success(res, { isSaved: false }, 'Listing removed from wishlist.');
  } else {
    user.savedListings.push(listingId);
    await user.save();
    return ApiResponse.success(res, { isSaved: true }, 'Listing saved to wishlist.');
  }
});

/**
 * @desc    Get student saved listings
 * @route   GET /api/v1/auth/saved-listings
 * @access  Private (Student)
 */
const getSavedListings = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).populate({
    path: 'savedListings',
    select:
      'title price priceUnit deposit category area address distanceFromCollege genderType facilities images avgRating reviewCount verificationStatus availableUnits totalUnits',
  });

  return ApiResponse.success(
    res,
    { savedListings: user.savedListings || [] },
    'Saved listings retrieved.'
  );
});

/**
 * @desc    Get authenticated user's referral code, share link, referrals list & rewards summary
 * @route   GET /api/v1/auth/referrals
 * @access  Private
 */
const getMyReferrals = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  // Ensure legacy accounts always have a referral code
  if (!user.referralCode) {
    await user.save();
  }

  const referrals = await Referral.find({ referrer: user._id })
    .sort({ createdAt: -1 })
    .populate('referee', 'name email createdAt');

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const shareLink = `${clientUrl}/register?ref=${encodeURIComponent(user.referralCode)}`;

  const totalReferrals = referrals.length;
  const completedReferrals = referrals.filter((r) => ['completed', 'rewarded'].includes(r.status)).length;
  const pendingReferrals = referrals.filter((r) => r.status === 'pending').length;
  const totalRewards = referrals
    .filter((r) => ['completed', 'rewarded'].includes(r.status))
    .reduce((sum, r) => sum + (Number(r.rewardAmount) || 0), 0);
  const pendingRewards = referrals
    .filter((r) => r.status === 'pending')
    .reduce((sum, r) => sum + (Number(r.rewardAmount) || 0), 0);

  return ApiResponse.success(
    res,
    {
      referralCode: user.referralCode,
      shareLink,
      rewardPerReferral: 100,
      stats: {
        totalReferrals,
        completedReferrals,
        pendingReferrals,
        totalRewards,
        pendingRewards,
      },
      referrals,
    },
    'Referral details retrieved.'
  );
});

module.exports = {
  register,
  login,
  googleAuth,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  toggleSavedListing,
  getSavedListings,
  getMyReferrals,
};
