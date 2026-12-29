const { Notification, User } = require('../models');
const sendEmail = require('./sendEmail');

/**
 * Dispatches an in-app notification via MongoDB and Socket.io,
 * and sends an email notification via Nodemailer (with dev logging fallback).
 *
 * @param {Object} params
 * @param {string|mongoose.Types.ObjectId} params.recipientId - Recipient user ID
 * @param {string|mongoose.Types.ObjectId} [params.senderId] - Optional sender user ID
 * @param {string} params.type - Notification enum type
 * @param {string} params.title - Notification headline
 * @param {string} params.message - Descriptive text
 * @param {string} [params.link] - Frontend route to navigate on click
 * @param {string} [params.emailSubject] - Custom email subject (defaults to title)
 * @param {string} [params.emailHtml] - Custom email HTML template
 * @param {Object} [params.io] - Socket.io server instance (optional if passed via req.app.get('io'))
 * @returns {Promise<Object>} Created Notification document
 */
const notify = async ({
  recipientId,
  senderId = null,
  type,
  title,
  message,
  link = '',
  emailSubject = null,
  emailHtml = null,
  io = null,
}) => {
  try {
    // 1. Persist notification in database
    const notification = await Notification.create({
      recipient: recipientId,
      sender: senderId,
      type,
      title,
      message,
      link,
      isRead: false,
    });

    // 2. Real-time push via Socket.io
    if (io) {
      const room = `user_${recipientId.toString()}`;
      io.to(room).emit('new_notification', {
        _id: notification._id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        link: notification.link,
        createdAt: notification.createdAt,
        isRead: false,
      });

      // Also emit updated unread count
      const unreadCount = await Notification.countDocuments({
        recipient: recipientId,
        isRead: false,
      });
      io.to(room).emit('unread_notification_count', { count: unreadCount });
    }

    // 3. Email dispatch (asynchronous, non-blocking)
    User.findById(recipientId)
      .select('name email')
      .then((recipientUser) => {
        if (recipientUser && recipientUser.email) {
          const subject = emailSubject || `[RentEasy] ${title}`;
          const html =
            emailHtml ||
            `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
              <div style="margin-bottom: 20px; border-bottom: 2px solid #1D4ED8; padding-bottom: 12px;">
                <h2 style="color: #1D4ED8; margin: 0; font-size: 20px;">Rent<span style="color: #F26A2A;">Easy</span></h2>
                <span style="font-size: 11px; color: #64748b; font-weight: 600;">Student Housing & Local Services</span>
              </div>
              <h3 style="color: #0f172a; margin-top: 0; font-size: 17px;">${title}</h3>
              <p style="color: #334155; font-size: 14px; line-height: 1.6;">Hello ${recipientUser.name || 'Student/Host'},</p>
              <p style="color: #334155; font-size: 14px; line-height: 1.6;">${message}</p>
              ${
                link
                  ? `<div style="margin: 24px 0;">
                      <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}${link}" style="background-color: #1D4ED8; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 13px; display: inline-block;">View in RentEasy</a>
                     </div>`
                  : ''
              }
              <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
              <p style="color: #94a3b8; font-size: 11px; margin: 0;">RentEasy Platform &bull; Alandi / Pune &bull; MITAOE Campus Area</p>
            </div>
            `;

          sendEmail({
            to: recipientUser.email,
            subject,
            text: `${title}\n\n${message}`,
            html,
          }).catch((err) => console.warn(`Notification email failed: ${err.message}`));
        }
      })
      .catch((err) => console.warn(`Recipient lookup error: ${err.message}`));

    return notification;
  } catch (error) {
    console.error('Failed to dispatch notification:', error.message);
    return null;
  }
};

module.exports = notify;
