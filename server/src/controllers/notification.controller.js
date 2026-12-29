const { Notification } = require('../models');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * @desc    Get user's notifications
 * @route   GET /api/v1/notifications
 * @access  Private
 */
const getMyNotifications = asyncHandler(async (req, res, next) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'name avatar role'),
    Notification.countDocuments({ recipient: req.user.id }),
    Notification.countDocuments({ recipient: req.user.id, isRead: false }),
  ]);

  return ApiResponse.success(
    res,
    {
      notifications,
      total,
      unreadCount,
      page,
      totalPages: Math.ceil(total / limit),
    },
    'Notifications fetched successfully.'
  );
});

/**
 * @desc    Get unread notification count
 * @route   GET /api/v1/notifications/unread-count
 * @access  Private
 */
const getUnreadCount = asyncHandler(async (req, res, next) => {
  const count = await Notification.countDocuments({
    recipient: req.user.id,
    isRead: false,
  });

  return ApiResponse.success(res, { count }, 'Unread count fetched.');
});

/**
 * @desc    Mark a notification as read
 * @route   PATCH /api/v1/notifications/:id/read
 * @access  Private
 */
const markAsRead = asyncHandler(async (req, res, next) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id },
    { isRead: true, readAt: new Date() },
    { new: true }
  );

  if (!notification) {
    return next(new ApiError(404, 'Notification not found.'));
  }

  // Update socket count
  const io = req.app.get('io');
  if (io) {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user.id,
      isRead: false,
    });
    io.to(`user_${req.user.id}`).emit('unread_notification_count', { count: unreadCount });
  }

  return ApiResponse.success(res, { notification }, 'Notification marked as read.');
});

/**
 * @desc    Mark all user's notifications as read
 * @route   PATCH /api/v1/notifications/read-all
 * @access  Private
 */
const markAllAsRead = asyncHandler(async (req, res, next) => {
  await Notification.updateMany(
    { recipient: req.user.id, isRead: false },
    { isRead: true, readAt: new Date() }
  );

  const io = req.app.get('io');
  if (io) {
    io.to(`user_${req.user.id}`).emit('unread_notification_count', { count: 0 });
  }

  return ApiResponse.success(res, null, 'All notifications marked as read.');
});

module.exports = {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
