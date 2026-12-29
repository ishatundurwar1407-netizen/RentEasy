import api from './api';

const recommendationService = {
  /**
   * Fetch personalized recommendations (with cold-start fallback & "Because you viewed...")
   * @param {Object} params { limit, category }
   */
  getRecommendations: async (params = {}) => {
    const res = await api.get('/recommendations', { params });
    return res.data;
  },

  /**
   * Fetch authenticated student's recently viewed listings
   * @param {number} limit
   */
  getRecentlyViewed: async (limit = 8) => {
    const res = await api.get('/recommendations/recently-viewed', { params: { limit } });
    return res.data;
  },
};

export default recommendationService;
