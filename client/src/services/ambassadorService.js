import api from './api';

const ambassadorService = {
  apply: async (payload) => {
    const res = await api.post('/ambassador/apply', payload);
    return res.data;
  },

  getMyApplication: async () => {
    const res = await api.get('/ambassador/me');
    return res.data;
  },
};

export default ambassadorService;
