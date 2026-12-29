import api from './api';

const chatService = {
  /**
   * Start or open existing chat conversation with host / student
   */
  startConversation: async ({ recipientId, listingId = null, initialMessage = '' }) => {
    const res = await api.post('/chat/conversations', {
      recipientId,
      listingId,
      initialMessage,
    });
    return res.data;
  },

  /**
   * Get all active conversations for current user with unread counts
   */
  getMyConversations: async () => {
    const res = await api.get('/chat/conversations');
    return res.data;
  },

  /**
   * Get message history for conversation
   */
  getConversationMessages: async (conversationId, page = 1, limit = 50) => {
    const res = await api.get(`/chat/conversations/${conversationId}/messages`, {
      params: { page, limit },
    });
    return res.data;
  },

  /**
   * Send text or attachment message in conversation
   */
  sendMessage: async (conversationId, { content, attachments = [] }) => {
    const res = await api.post(`/chat/conversations/${conversationId}/messages`, {
      content,
      attachments,
    });
    return res.data;
  },

  /**
   * Mark all unread messages in conversation as read
   */
  markAsRead: async (conversationId) => {
    const res = await api.patch(`/chat/conversations/${conversationId}/read`);
    return res.data;
  },
};

export default chatService;
