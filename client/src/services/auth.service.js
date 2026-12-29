import api from './api';

export const authService = {
  /**
   * Register a new user
   * @param {Object} userData
   */
  async register(userData) {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  /**
   * Login with email and password
   * @param {Object} credentials { email, password }
   */
  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  /**
   * Google sign-in
   * @param {Object} payload { email, name, avatar, firebaseUid, role }
   */
  async googleAuth(payload) {
    const response = await api.post('/auth/google', payload);
    return response.data;
  },

  /**
   * Get current authenticated user
   */
  async getMe() {
    const response = await api.get('/auth/me');
    return response.data;
  },

  /**
   * Update profile information
   * @param {Object} data
   */
  async updateProfile(data) {
    const response = await api.put('/auth/profile', data);
    return response.data;
  },

  /**
   * Change user password
   * @param {Object} data { currentPassword, newPassword }
   */
  async changePassword(data) {
    const response = await api.put('/auth/change-password', data);
    return response.data;
  },

  /**
   * Request password reset link
   * @param {string} email
   */
  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  /**
   * Reset password with token
   * @param {string} resetToken
   * @param {string} newPassword
   */
  async resetPassword(resetToken, newPassword) {
    const response = await api.put(`/auth/reset-password/${resetToken}`, { newPassword });
    return response.data;
  },

  /**
   * Toggle save listing to student wishlist
   * @param {string} listingId
   */
  async toggleSavedListing(listingId) {
    const response = await api.post(`/auth/saved-listings/${listingId}`);
    return response.data;
  },

  /**
   * Get student's saved wishlist listings
   */
  async getSavedListings() {
    const response = await api.get('/auth/saved-listings');
    return response.data;
  },

  /**
   * Get authenticated user's referral code, share link & rewards summary
   */
  async getReferrals() {
    const response = await api.get('/auth/referrals');
    return response.data;
  },
};

export default authService;
