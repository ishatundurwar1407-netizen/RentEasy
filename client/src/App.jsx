import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import RootLayout from './layouts/RootLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import RoleRoute from './components/common/RoleRoute';

// Eager load HomePage for fastest initial LCP; lazy-load all secondary routes
import HomePage from './pages/HomePage';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const StudentDashboardPage = lazy(() => import('./pages/student/StudentDashboardPage'));
const ProviderDashboardPage = lazy(() => import('./pages/provider/ProviderDashboardPage'));
const ProviderBookingsPage = lazy(() => import('./pages/provider/ProviderBookingsPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const ListingsPage = lazy(() => import('./pages/ListingsPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const ListingDetailPage = lazy(() => import('./pages/ListingDetailPage'));
const CommunityPage = lazy(() => import('./pages/CommunityPage'));
const HelpCenterPage = lazy(() => import('./pages/HelpCenterPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const AmbassadorPage = lazy(() => import('./pages/AmbassadorPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const PageLoader = () => (
  <div
    role="status"
    aria-live="polite"
    className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4"
  >
    <div className="w-10 h-10 rounded-full border-4 border-blue-200 dark:border-blue-900 border-t-brand-blue animate-spin" />
    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
      Loading page…
    </span>
  </div>
);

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
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<RootLayout />}>
                  <Route index element={<HomePage />} />

                  {/* Discovery & Listings Routes */}
                  <Route path="listings" element={<ListingsPage />} />
                  <Route path="services" element={<ServicesPage />} />
                  <Route path="listings/:id" element={<ListingDetailPage />} />
                  <Route path="community" element={<CommunityPage />} />
                  <Route path="help" element={<HelpCenterPage />} />
                  <Route path="about" element={<AboutPage />} />
                  <Route path="contact" element={<ContactPage />} />
                  <Route path="privacy" element={<PrivacyPolicyPage />} />
                  <Route path="terms" element={<TermsPage />} />
                  <Route path="ambassador" element={<AmbassadorPage />} />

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
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </Router>
          <Toaster position="top-right" />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
