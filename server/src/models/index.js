/**
 * RentEasy Models Registry
 * Central export point for all Mongoose models.
 */
const User = require('./User');
const Listing = require('./Listing');
const Booking = require('./Booking');
const Review = require('./Review');
const Conversation = require('./Conversation');
const Message = require('./Message');
const Notification = require('./Notification');
const SupportTicket = require('./SupportTicket');
const Feedback = require('./Feedback');
const SubscriptionPlan = require('./SubscriptionPlan');
const Subscription = require('./Subscription');
const CommunityPost = require('./CommunityPost');
const Referral = require('./Referral');
const ActivityLog = require('./ActivityLog');
const AuditLog = require('./AuditLog');
const PlatformSetting = require('./PlatformSetting');
const AmbassadorApplication = require('./AmbassadorApplication');
const ContactMessage = require('./ContactMessage');

module.exports = {
  User,
  Listing,
  Booking,
  Review,
  Conversation,
  Message,
  Notification,
  SupportTicket,
  Feedback,
  SubscriptionPlan,
  Subscription,
  CommunityPost,
  Referral,
  ActivityLog,
  AuditLog,
  PlatformSetting,
  AmbassadorApplication,
  ContactMessage,
};
