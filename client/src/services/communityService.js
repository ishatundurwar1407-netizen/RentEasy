import api from './api';

const communityService = {
  getPosts: async (params = {}) => {
    const res = await api.get('/community', { params });
    return res.data;
  },

  createPost: async (payload) => {
    const res = await api.post('/community', payload);
    return res.data;
  },

  toggleLike: async (postId) => {
    const res = await api.post(`/community/${postId}/like`);
    return res.data;
  },

  addComment: async (postId, text) => {
    const res = await api.post(`/community/${postId}/comments`, { text });
    return res.data;
  },

  reportPost: async (postId, reason) => {
    const res = await api.post(`/community/${postId}/report`, { reason });
    return res.data;
  },

  deletePost: async (postId) => {
    const res = await api.delete(`/community/${postId}`);
    return res.data;
  },
};

export default communityService;
