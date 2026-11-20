import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import authService from '../services/auth.service';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('renteasy_token') || null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize and verify existing session
  const loadUser = useCallback(async () => {
    const savedToken = localStorage.getItem('renteasy_token');
    if (!savedToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await authService.getMe();
      setUser(data.user);
    } catch (error) {
      console.warn('Session expired or invalid token:', error.message);
      localStorage.removeItem('renteasy_token');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Login handler
  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const data = await authService.login({ email, password });
      localStorage.setItem('renteasy_token', data.token);
      setToken(data.token);
      setUser(data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      return { success: true, user: data.user };
    } catch (error) {
      toast.error(error.message || 'Login failed. Please check your credentials.');
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  };

  // Register handler
  const register = async (userData) => {
    setIsLoading(true);
    try {
      const data = await authService.register(userData);
      localStorage.setItem('renteasy_token', data.token);
      setToken(data.token);
      setUser(data.user);
      toast.success(`Welcome to RentEasy, ${data.user.name}!`);
      return { success: true, user: data.user };
    } catch (error) {
      toast.error(error.message || 'Registration failed.');
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  };

  // Google OAuth handler
  const googleLogin = async (payload = {}) => {
    setIsLoading(true);
    try {
      const data = await authService.googleAuth(payload);
      localStorage.setItem('renteasy_token', data.token);
      setToken(data.token);
      setUser(data.user);
      toast.success(`Signed in via Google as ${data.user.name}`);
      return { success: true, user: data.user };
    } catch (error) {
      toast.error(error.message || 'Google authentication failed.');
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('renteasy_token');
    setToken(null);
    setUser(null);
    toast.success('Signed out successfully.');
  };

  // Profile update handler
  const updateProfile = async (formData) => {
    try {
      const data = await authService.updateProfile(formData);
      setUser(data.user);
      toast.success('Profile updated successfully.');
      return { success: true, user: data.user };
    } catch (error) {
      toast.error(error.message || 'Failed to update profile.');
      return { success: false, error: error.message };
    }
  };

  // Toggle wishlist item
  const toggleSaved = async (listingId) => {
    if (!user) {
      toast.error('Please sign in to save listings to your wishlist.');
      return false;
    }
    try {
      const data = await authService.toggleSavedListing(listingId);
      const isSaved = data.isSaved;

      setUser((prev) => {
        if (!prev) return prev;
        const currentSaved = prev.savedListings || [];
        const updatedSaved = isSaved
          ? [...currentSaved, listingId]
          : currentSaved.filter((id) => (typeof id === 'string' ? id !== listingId : id._id !== listingId));
        return { ...prev, savedListings: updatedSaved };
      });

      if (isSaved) {
        toast.success('Saved to Wishlist!');
      } else {
        toast('Removed from Wishlist', { icon: '🗑️' });
      }
      return isSaved;
    } catch (error) {
      toast.error(error.message || 'Could not update wishlist.');
      return false;
    }
  };

  const isSaved = (listingId) => {
    if (!user || !user.savedListings) return false;
    return user.savedListings.some((id) =>
      typeof id === 'string' ? id === listingId : id?._id === listingId
    );
  };

  const value = {
    user,
    token,
    role: user?.role || null,
    isAuthenticated: !!user,
    isStudent: user?.role === 'student',
    isProvider: user?.role === 'provider',
    isAdmin: user?.role === 'admin',
    isLoading,
    login,
    register,
    googleLogin,
    logout,
    updateProfile,
    toggleSaved,
    isSaved,
    refreshUser: loadUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
