import api from './api';

const adminService = {
  // Overview & KPIs
  getOverview: async (params = {}) => {
    const res = await api.get('/admin/overview', { params });
    return res.data;
  },

  // Verification Queue
  getVerificationQueue: async (params = {}) => {
    const res = await api.get('/admin/verification-queue', { params });
    return res.data;
  },

  verifyListing: async (listingId, payload) => {
    const res = await api.patch(`/admin/listings/${listingId}/verify`, payload);
    return res.data;
  },

  // Review Moderation
  getModerationReviews: async (params = {}) => {
    const res = await api.get('/admin/reviews', { params });
    return res.data;
  },

  moderateReview: async (reviewId, payload) => {
    const res = await api.patch(`/admin/reviews/${reviewId}/moderate`, payload);
    return res.data;
  },

  // Users Management
  getUsers: async (params = {}) => {
    const res = await api.get('/admin/users', { params });
    return res.data;
  },

  toggleBlockUser: async (userId, payload) => {
    const res = await api.patch(`/admin/users/${userId}/block`, payload);
    return res.data;
  },

  updateUserRole: async (userId, role) => {
    const res = await api.patch(`/admin/users/${userId}/role`, { role });
    return res.data;
  },

  // Platform Settings
  getSettings: async () => {
    const res = await api.get('/admin/settings');
    return res.data;
  },

  updateSettings: async (payload) => {
    const res = await api.put('/admin/settings', payload);
    return res.data;
  },

  // Support Tickets & Feedback / CSAT
  getSupportTickets: async (params = {}) => {
    const res = await api.get('/admin/support', { params });
    return res.data;
  },

  updateSupportTicket: async (ticketId, payload) => {
    const res = await api.patch(`/admin/support/${ticketId}`, payload);
    return res.data;
  },

  getFeedbackOverview: async () => {
    const res = await api.get('/admin/feedback');
    return res.data;
  },

  // Audit Log
  getAuditLogs: async (params = {}) => {
    const res = await api.get('/admin/audit-logs', { params });
    return res.data;
  },

  // CSV Export (downloads file directly via Blob)
  exportCsv: async (type, params = {}) => {
    const blob = await api.get(`/admin/export/${type}`, {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `renteasy-${type}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default adminService;
