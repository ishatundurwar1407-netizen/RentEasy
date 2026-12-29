const { Conversation, Message, Listing, User } = require('../models');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../middleware/asyncHandler');
const notify = require('../utils/notify');

/**
 * @desc    Start or retrieve an existing conversation
 * @route   POST /api/v1/chat/conversations
 * @access  Private
 */
const startConversation = asyncHandler(async (req, res, next) => {
  const listingId = req.body.listingId;
  const recipientId = req.body.recipientId || req.body.receiverId || req.body.hostId;
  const initialMessage = req.body.initialMessage || '';
  const senderId = req.user.id;

  if (!recipientId) {
    return next(new ApiError(400, 'Recipient ID is required.'));
  }

  if (senderId === recipientId) {
    return next(new ApiError(400, 'You cannot start a chat conversation with yourself.'));
  }

  // Check if conversation already exists between these 2 users for this listing (or generally)
  const query = {
    participants: { $all: [senderId, recipientId] },
  };
  if (listingId) {
    query.listing = listingId;
  }

  let conversation = await Conversation.findOne(query)
    .populate('participants', 'name email avatar role phone')
    .populate('listing', 'title price address images category');

  // If not found, create new conversation
  if (!conversation) {
    conversation = await Conversation.create({
      participants: [senderId, recipientId],
      listing: listingId || null,
      readBy: [senderId],
      lastMessage: initialMessage
        ? {
            text: initialMessage,
            sender: senderId,
            sentAt: new Date(),
          }
        : undefined,
    });

    conversation = await Conversation.findById(conversation._id)
      .populate('participants', 'name email avatar role phone')
      .populate('listing', 'title price address images category');
  }

  // If initial message provided and brand new message needs to be recorded
  if (initialMessage) {
    const messageDoc = await Message.create({
      conversation: conversation._id,
      sender: senderId,
      recipient: recipientId,
      content: initialMessage,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${conversation._id}`).emit('new_message', messageDoc);
      await notify({
        recipientId,
        senderId,
        type: 'new_message',
        title: `Message from ${req.user.name}`,
        message: initialMessage,
        link: '/chat',
        io,
      });
    }
  }

  return ApiResponse.success(res, { conversation }, 'Conversation ready.');
});

/**
 * @desc    Get all conversations for authenticated user
 * @route   GET /api/v1/chat/conversations
 * @access  Private
 */
const getMyConversations = asyncHandler(async (req, res, next) => {
  const conversations = await Conversation.find({
    participants: req.user.id,
  })
    .sort({ updatedAt: -1 })
    .populate('participants', 'name email avatar role phone')
    .populate('listing', 'title price address images category');

  // Compute unread counts for each conversation
  const conversationsWithUnread = await Promise.all(
    conversations.map(async (conv) => {
      const unreadCount = await Message.countDocuments({
        conversation: conv._id,
        recipient: req.user.id,
        isRead: false,
      });

      return {
        ...conv.toObject(),
        unreadCount,
      };
    })
  );

  return ApiResponse.success(
    res,
    { conversations: conversationsWithUnread },
    'Conversations fetched successfully.'
  );
});

/**
 * @desc    Get message history for a conversation
 * @route   GET /api/v1/chat/conversations/:id/messages
 * @access  Private
 */
const getConversationMessages = asyncHandler(async (req, res, next) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    return next(new ApiError(404, 'Conversation not found.'));
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === req.user.id
  );
  if (!isParticipant) {
    return next(new ApiError(403, 'Unauthorized to view this conversation.'));
  }

  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 50;
  const skip = (page - 1) * limit;

  const messages = await Message.find({ conversation: req.params.id })
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(limit)
    .populate('sender', 'name avatar role');

  // Mark all unread messages sent to current user as read
  await Message.updateMany(
    {
      conversation: req.params.id,
      recipient: req.user.id,
      isRead: false,
    },
    { isRead: true, readAt: new Date() }
  );

  // Add user to readBy
  if (!conversation.readBy.some((u) => u.toString() === req.user.id)) {
    conversation.readBy.push(req.user.id);
    await conversation.save();
  }

  return ApiResponse.success(
    res,
    {
      messages,
      total: messages.length,
    },
    'Messages fetched successfully.'
  );
});

/**
 * @desc    Send a message within a conversation
 * @route   POST /api/v1/chat/conversations/:id/messages
 * @access  Private
 */
const sendMessage = asyncHandler(async (req, res, next) => {
  const { content, attachments = [] } = req.body;
  const conversationId = req.params.id;
  const senderId = req.user.id;

  if (!content && (!attachments || attachments.length === 0)) {
    return next(new ApiError(400, 'Message content or attachment is required.'));
  }

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return next(new ApiError(404, 'Conversation not found.'));
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === senderId
  );
  if (!isParticipant) {
    return next(new ApiError(403, 'Unauthorized. You are not a participant in this conversation.'));
  }

  const recipientId = conversation.participants.find(
    (p) => p.toString() !== senderId
  );

  const message = await Message.create({
    conversation: conversationId,
    sender: senderId,
    recipient: recipientId,
    content: content || 'Sent an attachment',
    attachments,
  });

  const populatedMessage = await Message.findById(message._id).populate(
    'sender',
    'name avatar role'
  );

  // Update conversation lastMessage & reset readBy
  conversation.lastMessage = {
    text: content || 'Photo attachment',
    sender: senderId,
    sentAt: new Date(),
  };
  conversation.readBy = [senderId];
  await conversation.save();

  // Socket.io Real-time dispatch
  const io = req.app.get('io');
  if (io) {
    // Emit to conversation room
    io.to(`conversation_${conversationId}`).emit('new_message', populatedMessage);

    // Push notification to recipient
    await notify({
      recipientId,
      senderId,
      type: 'new_message',
      title: `New message from ${req.user.name}`,
      message: content || 'Shared an image with you',
      link: '/chat',
      io,
    });
  }

  return ApiResponse.created(res, { message: populatedMessage }, 'Message sent.');
});

/**
 * @desc    Mark conversation messages as read
 * @route   PATCH /api/v1/chat/conversations/:id/read
 * @access  Private
 */
const markConversationAsRead = asyncHandler(async (req, res, next) => {
  const conversationId = req.params.id;

  await Message.updateMany(
    {
      conversation: conversationId,
      recipient: req.user.id,
      isRead: false,
    },
    { isRead: true, readAt: new Date() }
  );

  await Conversation.findByIdAndUpdate(conversationId, {
    $addToSet: { readBy: req.user.id },
  });

  return ApiResponse.success(res, null, 'Conversation marked as read.');
});

module.exports = {
  startConversation,
  getMyConversations,
  getConversationMessages,
  sendMessage,
  markConversationAsRead,
};
