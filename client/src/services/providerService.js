import api from './api';

const providerService = {
  // Overview KPIs
  getOverview: async () => {
    const res = await api.get('/provider/overview');
    return res.data;
  },

  // Provider Listings
  getListings: async () => {
    const res = await api.get('/provider/listings');
    return res.data;
  },

  createListing: async (formData) => {
    const res = await api.post('/listings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  updateListing: async (id, payload, isMultipart = false) => {
    const res = await api.put(
      `/listings/${id}`,
      payload,
      isMultipart ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },

  deleteListing: async (id) => {
    const res = await api.delete(`/listings/${id}`);
    return res.data;
  },

  toggleBoost: async (id) => {
    const res = await api.patch(`/provider/listings/${id}/boost`);
    return res.data;
  },

  // Availability (emits Socket.io availability_updated & room_availability)
  updateAvailability: async (id, { availableUnits, totalUnits }) => {
    const res = await api.patch(`/listings/${id}/availability`, {
      availableUnits,
      totalUnits,
    });
    return res.data;
  },

  // Reviews across provider's listings
  getReviews: async () => {
    const res = await api.get('/provider/reviews');
    return res.data;
  },

  // Earnings analytics for Recharts
  getEarnings: async () => {
    const res = await api.get('/provider/earnings');
    return res.data;
  },

  // Verification / KYC
  getVerification: async () => {
    const res = await api.get('/provider/verification');
    return res.data;
  },

  submitVerification: async (formData) => {
    const res = await api.post('/provider/verification', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  // Subscriptions
  getPlans: async () => {
    const res = await api.get('/subscriptions/plans');
    return res.data;
  },

  getMySubscription: async () => {
    const res = await api.get('/subscriptions/me');
    return res.data;
  },

  switchToFree: async () => {
    const res = await api.post('/subscriptions/switch-free');
    return res.data;
  },

  createSubscriptionOrder: async (tier) => {
    const res = await api.post('/subscriptions/create-order', { tier });
    return res.data;
  },

  verifySubscriptionPayment: async (payload) => {
    const res = await api.post('/subscriptions/verify-payment', payload);
    return res.data;
  },
};

export default providerService;
