import api from './api';

const notificationService = {
  /**
   * Get user's recent notifications with pagination
   */
  getMyNotifications: async (page = 1, limit = 20) => {
    const res = await api.get('/notifications', { params: { page, limit } });
    return res.data;
  },

  /**
   * Get real-time unread notification count
   */
  getUnreadCount: async () => {
    const res = await api.get('/notifications/unread-count');
    return res.data;
  },

  /**
   * Mark single notification as read
   */
  markAsRead: async (id) => {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data;
  },

  /**
   * Mark all notifications as read
   */
  markAllAsRead: async () => {
    const res = await api.patch('/notifications/read-all');
    return res.data;
  },
};

export default notificationService;
