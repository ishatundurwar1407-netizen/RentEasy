import api from './api';

export const reviewService = {
  getReviews: async (listingId, params = {}) => {
    return api.get(`/reviews/listing/${listingId}`, { params });
  },

  getMyReviews: async () => {
    const res = await api.get('/reviews/my-reviews');
    return res.data;
  },

  checkEligibility: async (listingId) => {
    return api.get(`/reviews/eligibility/${listingId}`);
  },

  createReview: async (reviewData) => {
    return api.post('/reviews', reviewData);
  },

  replyToReview: async (reviewId, message) => {
    return api.post(`/reviews/${reviewId}/reply`, { message });
  },

  voteHelpful: async (reviewId) => {
    return api.post(`/reviews/${reviewId}/vote-helpful`);
  },

  reportReview: async (reviewId, reason = '') => {
    return api.post(`/reviews/${reviewId}/report`, { reason });
  },

  deleteReview: async (reviewId) => {
    return api.delete(`/reviews/${reviewId}`);
  },
};

export default reviewService;
