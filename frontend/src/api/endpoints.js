import apiClient, { createIdempotencyKey } from './client';

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  refresh: () => apiClient.post('/auth/refresh').then((r) => r.data),
  getMe: () => apiClient.get('/auth/me').then((r) => r.data),
  verifyEmail: (token) =>
    apiClient.get('/auth/verify-email', { params: { token } }).then((r) => r.data),
  resendVerification: (email) =>
    apiClient.post('/auth/resend-verification', { email }).then((r) => r.data),
  forgetPassword: (email) =>
    apiClient.post('/auth/forget-password', { email }).then((r) => r.data),
  resetPassword: (token, password) =>
    apiClient.post(`/auth/reset-password/${encodeURIComponent(token)}`, { password }).then((r) => r.data),
};

export const auditoriumApi = {
  getAll: () => apiClient.get('/auditoriums/viewAllAuditoriums').then((r) => r.data),
  getById: (id) =>
    apiClient.get(`/auditoriums/viewAuditorium/${encodeURIComponent(id)}`).then((r) => r.data),
  create: (formData) =>
    apiClient
      .post('/auditoriums/createAuditorium', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  update: (id, formData) =>
    apiClient
      .put(`/auditoriums/updateAuditorium/${encodeURIComponent(id)}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  remove: (id) =>
    apiClient.delete(`/auditoriums/deleteAuditorium/${encodeURIComponent(id)}`).then((r) => r.data),
};

export const bookingApi = {
  getCalendar: (auditoriumId, month) =>
    apiClient
      .get('/bookings/calendar', { params: { auditoriumId, month } })
      .then((r) => r.data),
  create: (payload) => apiClient.post('/bookings/createBooking', payload).then((r) => r.data),
  getMyBookings: (params = {}) =>
    apiClient.get('/bookings/my-bookings', { params }).then((r) => r.data),
  cancel: (id) => apiClient.put(`/bookings/cancel/${encodeURIComponent(id)}`).then((r) => r.data),
  getAll: (params = {}) => apiClient.get('/bookings/all', { params }).then((r) => r.data),
  updateStatus: (id, status) =>
    apiClient.put(`/bookings/status/${encodeURIComponent(id)}`, { status }).then((r) => r.data),
};

export const paymentApi = {
  createOrder: (bookingId, idempotencyKey) =>
    apiClient
      .post(
        `/payments/create-order/${encodeURIComponent(bookingId)}`,
        {},
        {
          headers: {
            'idempotency-key': idempotencyKey || createIdempotencyKey(`order_${bookingId}`),
          },
        }
      )
      .then((r) => r.data),
  verify: (payload, idempotencyKey) =>
    apiClient
      .post('/payments/verify', payload, {
        headers: {
          'idempotency-key':
            idempotencyKey || createIdempotencyKey(`verify_${payload.bookingId}`),
        },
      })
      .then((r) => r.data),
  getReceipt: (bookingId) =>
    apiClient
      .get(`/payments/${encodeURIComponent(bookingId)}/receipt`, { params: { format: 'json' } })
      .then((r) => r.data),
  downloadReceiptPdf: (bookingId) =>
    apiClient.get(`/payments/${encodeURIComponent(bookingId)}/receipt/download`, {
      responseType: 'blob',
    }),
};

export const notificationApi = {
  getAll: (params = {}) => apiClient.get('/notifications', { params }).then((r) => r.data),
  getUnreadCount: () => apiClient.get('/notifications/unread-count').then((r) => r.data),
  markAsRead: (id) => apiClient.patch(`/notifications/${encodeURIComponent(id)}`).then((r) => r.data),
  markAllAsRead: () => apiClient.patch('/notifications/read-all').then((r) => r.data),
  remove: (id) => apiClient.delete(`/notifications/${encodeURIComponent(id)}`).then((r) => r.data),
};
