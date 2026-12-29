import api from './api';

const bookingService = {
  /**
   * Submit reservation request for a bed / listing
   */
  createBooking: async (payload) => {
    const res = await api.post('/bookings', payload);
    return res.data;
  },

  /**
   * Get authenticated student's bookings
   */
  getMyBookings: async () => {
    const res = await api.get('/bookings/my-bookings');
    return res.data;
  },

  /**
   * Get property provider's incoming booking requests
   */
  getProviderBookings: async () => {
    const res = await api.get('/bookings/provider-requests');
    return res.data;
  },

  /**
   * Get single booking by ID
   */
  getBookingById: async (id) => {
    const res = await api.get(`/bookings/${id}`);
    return res.data;
  },

  /**
   * Host approves or rejects a booking request
   */
  updateBookingStatus: async (id, status, rejectionReason = '') => {
    const res = await api.patch(`/bookings/${id}/status`, { status, rejectionReason });
    return res.data;
  },

  /**
   * Initialize Razorpay / Mock order for token advance
   */
  createPaymentOrder: async (id) => {
    const res = await api.post(`/bookings/${id}/create-payment-order`);
    return res.data;
  },

  /**
   * Verify Razorpay payment signature & confirm reservation
   */
  verifyPayment: async (id, paymentData) => {
    const res = await api.post(`/bookings/${id}/verify-payment`, paymentData);
    return res.data;
  },

  /**
   * Cancel booking & request refund
   */
  cancelBooking: async (id, reason) => {
    const res = await api.post(`/bookings/${id}/cancel`, { reason });
    return res.data;
  },

  /**
   * Get printable receipt data for confirmed booking
   */
  getBookingReceipt: async (id) => {
    const res = await api.get(`/bookings/${id}/receipt`);
    return res.data;
  },

  /**
   * Platform revenue & commission analytics
   */
  getRevenueAnalytics: async () => {
    const res = await api.get('/bookings/analytics/revenue');
    return res.data;
  },
};

export default bookingService;
