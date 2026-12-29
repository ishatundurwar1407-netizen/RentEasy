/**
 * RentEasy Socket.io Real-Time Manager
 * Handles user room subscriptions, real-time chat broadcasts, typing indicators, and presence.
 */

const onlineUsers = new Map(); // userId -> Set of socketIds

const initSocketManager = (io) => {
  io.on('connection', (socket) => {
    let currentUserId = null;

    // User joins their personal room for notifications & direct updates
    socket.on('join_user', (userId) => {
      if (!userId) return;
      currentUserId = userId.toString();
      socket.join(`user_${currentUserId}`);

      if (!onlineUsers.has(currentUserId)) {
        onlineUsers.set(currentUserId, new Set());
      }
      onlineUsers.get(currentUserId).add(socket.id);

      // Broadcast online status to interested peers
      io.emit('user_presence_change', {
        userId: currentUserId,
        isOnline: true,
      });
    });

    // Check if specific users are online
    socket.on('check_online_users', (userIds = [], callback) => {
      if (typeof callback === 'function') {
        const statuses = {};
        userIds.forEach((id) => {
          statuses[id] = onlineUsers.has(id.toString()) && onlineUsers.get(id.toString()).size > 0;
        });
        callback(statuses);
      }
    });

    // Join specific conversation room for real-time messaging
    socket.on('join_conversation', (conversationId) => {
      if (!conversationId) return;
      socket.join(`conversation_${conversationId}`);
    });

    // Leave conversation room
    socket.on('leave_conversation', (conversationId) => {
      if (!conversationId) return;
      socket.leave(`conversation_${conversationId}`);
    });

    // Typing indicators
    socket.on('typing', ({ conversationId, userId, userName }) => {
      if (!conversationId) return;
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        conversationId,
        userId,
        userName,
      });
    });

    socket.on('stop_typing', ({ conversationId, userId }) => {
      if (!conversationId) return;
      socket.to(`conversation_${conversationId}`).emit('user_stop_typing', {
        conversationId,
        userId,
      });
    });

    // Disconnect cleanup
    socket.on('disconnect', () => {
      if (currentUserId && onlineUsers.has(currentUserId)) {
        const userSockets = onlineUsers.get(currentUserId);
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(currentUserId);
          io.emit('user_presence_change', {
            userId: currentUserId,
            isOnline: false,
          });
        }
      }
    });
  });
};

module.exports = { initSocketManager };
