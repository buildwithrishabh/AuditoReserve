import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

import PublicLayout from './components/layout/PublicLayout';
import WorkspaceLayout from './components/layout/WorkspaceLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import RouteErrorBoundary from './components/ui/RouteErrorBoundary';
import { LoadingScreen } from './components/ui/Feedback';

// Eagerly loaded landing page for fastest initial paint on "/"
import HomePage from './pages/public/HomePage';

// Route-level code splitting via React.lazy()
const AuditoriumsPage = lazy(() => import('./pages/public/AuditoriumsPage'));
const AuditoriumDetailPage = lazy(() => import('./pages/public/AuditoriumDetailPage'));
const HowItWorksPage = lazy(() => import('./pages/public/HowItWorksPage'));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));

// Auth pages
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));

// Shared workspace pages
const NotificationsPage = lazy(() => import('./pages/shared/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/shared/ProfilePage'));

// Student workspace pages
const StudentDashboardPage = lazy(() => import('./pages/student/StudentDashboardPage'));
const MyBookingsPage = lazy(() => import('./pages/student/MyBookingsPage'));
const PaymentPage = lazy(() => import('./pages/student/PaymentPage'));

// Admin workspace pages
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage'));
const AdminAuditoriumsPage = lazy(() => import('./pages/admin/AdminAuditoriumsPage'));
const AuditoriumFormPage = lazy(() => import('./pages/admin/AuditoriumFormPage'));

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <BrowserRouter>
                <RouteErrorBoundary>
                  <Suspense fallback={<LoadingScreen label="Loading page..." />}>
                    <Routes>
                    {/* Public Experience */}
                    <Route element={<PublicLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/auditoriums" element={<AuditoriumsPage />} />
                      <Route path="/auditoriums/:id" element={<AuditoriumDetailPage />} />
                      <Route path="/availability" element={<Navigate to="/auditoriums" replace />} />
                      <Route path="/how-it-works" element={<HowItWorksPage />} />
                    </Route>

                    {/* Authentication (supports both ?token= email links and :token path) */}
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

                    {/* Student Workspace */}
                    <Route
                      path="/student"
                      element={
                        <ProtectedRoute allowedRoles={['student']}>
                          <WorkspaceLayout role="student" />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<Navigate to="/student/dashboard" replace />} />
                      <Route path="dashboard" element={<StudentDashboardPage />} />
                      <Route
                        path="auditoriums"
                        element={<AuditoriumsPage linkPrefix="/student/auditoriums" inWorkspace />}
                      />
                      <Route
                        path="auditoriums/:id"
                        element={<AuditoriumDetailPage inWorkspace />}
                      />
                      <Route path="my-bookings" element={<MyBookingsPage />} />
                      <Route path="payment/:bookingId" element={<PaymentPage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="profile" element={<ProfilePage />} />
                    </Route>

                    {/* Administrator Workspace */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute allowedRoles={['admin']}>
                          <WorkspaceLayout role="admin" />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<Navigate to="/admin/dashboard" replace />} />
                      <Route path="dashboard" element={<AdminDashboardPage />} />
                      <Route path="bookings" element={<AdminBookingsPage />} />
                      <Route path="auditoriums" element={<AdminAuditoriumsPage />} />
                      <Route path="auditoriums/new" element={<AuditoriumFormPage mode="create" />} />
                      <Route path="auditoriums/:id/edit" element={<AuditoriumFormPage mode="edit" />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="profile" element={<ProfilePage />} />
                    </Route>

                    {/* Catch-all 404 */}
                    <Route element={<PublicLayout />}>
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                    </Routes>
                  </Suspense>
                </RouteErrorBoundary>
              </BrowserRouter>
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
