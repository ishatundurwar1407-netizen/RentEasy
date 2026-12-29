import api from './api';

const supportService = {
  getFaqs: async (params = {}) => {
    const res = await api.get('/support/faqs', { params });
    return res.data;
  },

  createTicket: async (payload) => {
    const res = await api.post('/support/tickets', payload);
    return res.data;
  },

  getMyTickets: async () => {
    const res = await api.get('/support/tickets/my');
    return res.data;
  },

  getEligibleCsatBookings: async () => {
    const res = await api.get('/support/csat/eligible');
    return res.data;
  },

  submitFeedback: async (payload) => {
    const res = await api.post('/support/feedback', payload);
    return res.data;
  },

  submitContactMessage: async (payload) => {
    const res = await api.post('/support/contact', payload);
    return res.data;
  },
};

export default supportService;
