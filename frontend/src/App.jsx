import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

import PublicLayout from './components/layout/PublicLayout';
import WorkspaceLayout from './components/layout/WorkspaceLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';

// Public pages
import HomePage from './pages/public/HomePage';
import AuditoriumsPage from './pages/public/AuditoriumsPage';
import AuditoriumDetailPage from './pages/public/AuditoriumDetailPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import NotFoundPage from './pages/public/NotFoundPage';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Shared workspace pages
import NotificationsPage from './pages/shared/NotificationsPage';
import ProfilePage from './pages/shared/ProfilePage';

// Student workspace pages
import StudentDashboardPage from './pages/student/StudentDashboardPage';
import MyBookingsPage from './pages/student/MyBookingsPage';
import PaymentPage from './pages/student/PaymentPage';

// Admin workspace pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminAuditoriumsPage from './pages/admin/AdminAuditoriumsPage';
import AuditoriumFormPage from './pages/admin/AuditoriumFormPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            <BrowserRouter>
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
            </BrowserRouter>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
    </MotionConfig>
  );
}
