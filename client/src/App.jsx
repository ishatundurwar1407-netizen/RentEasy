import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import RootLayout from './layouts/RootLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';
import StudentDashboardPage from './pages/student/StudentDashboardPage';
import ProviderDashboardPage from './pages/provider/ProviderDashboardPage';
import ProviderBookingsPage from './pages/provider/ProviderBookingsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ListingsPage from './pages/ListingsPage';
import ListingDetailPage from './pages/ListingDetailPage';
import CommunityPage from './pages/CommunityPage';
import AboutPage from './pages/AboutPage';
import ProtectedRoute from './components/common/ProtectedRoute';
import RoleRoute from './components/common/RoleRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <Router>
            <Routes>
              <Route path="/" element={<RootLayout />}>
                <Route index element={<HomePage />} />
                
                {/* Discovery & Listings Routes */}
                <Route path="listings" element={<ListingsPage />} />
                <Route path="listings/:id" element={<ListingDetailPage />} />
                <Route path="community" element={<CommunityPage />} />
                <Route path="about" element={<AboutPage />} />

                {/* Auth Routes */}
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="provider/register" element={<RegisterPage />} />
                <Route path="reset-password/:resetToken" element={<ResetPasswordPage />} />
                
                {/* Protected User Profile */}
                <Route
                  path="profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* Student Dashboard (Student role only) */}
                <Route
                  path="dashboard"
                  element={
                    <RoleRoute allowedRoles={['student']}>
                      <StudentDashboardPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="student/dashboard"
                  element={<Navigate to="/dashboard" replace />}
                />
                {/* Provider Dashboard (Provider role only) */}
                <Route
                  path="provider"
                  element={
                    <RoleRoute allowedRoles={['provider']}>
                      <ProviderDashboardPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="provider/dashboard"
                  element={<Navigate to="/provider" replace />}
                />
                <Route
                  path="provider/bookings"
                  element={
                    <RoleRoute allowedRoles={['provider', 'admin']}>
                      <ProviderBookingsPage />
                    </RoleRoute>
                  }
                />
                {/* Admin Dashboard (Admin role only) */}
                <Route
                  path="admin"
                  element={
                    <RoleRoute allowedRoles={['admin']}>
                      <AdminDashboardPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="admin/dashboard"
                  element={<Navigate to="/admin" replace />}
                />

                {/* 404 Catch-All */}
                <Route
                  path="*"
                  element={
                    <div className="py-24 text-center space-y-3">
                      <h2 className="text-2xl font-bold dark:text-white">Page Not Found</h2>
                      <p className="text-slate-500 text-sm">The requested page does not exist.</p>
                      <a href="/" className="inline-block text-xs font-bold text-brand-blue hover:underline">
                        Return Home
                      </a>
                    </div>
                  }
                />
              </Route>
            </Routes>
          </Router>
          <Toaster position="top-right" />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
