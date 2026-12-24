import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import HomePage from '../pages/public/HomePage';
import LoginPage from '../pages/auth/LoginPage';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import apiClient from '../api/client';
import { bookingApi, notificationApi, paymentApi } from '../api/endpoints';

const mockLogin = vi.fn();
const mockGetAllAuditoriums = vi.fn();
const mockResendVerification = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    isAdmin: false,
    isStudent: false,
    login: mockLogin,
  }),
}));

vi.mock('../api/endpoints', async () => {
  const actual = await vi.importActual('../api/endpoints');
  return {
    ...actual,
    auditoriumApi: {
      ...actual.auditoriumApi,
      getAll: (...args) => mockGetAllAuditoriums(...args),
    },
    authApi: {
      ...actual.authApi,
      resendVerification: (...args) => mockResendVerification(...args),
    },
  };
});

function renderWithProviders(ui, { initialEntries = ['/'] } = {}) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('endpoints path parameter encoding', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('encodes special characters in resource IDs to prevent path traversal or query injection', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} });
    const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: {} });
    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: {} });
    const delSpy = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: {} });

    const maliciousId = '../admin?x=1#frag';
    const encoded = encodeURIComponent(maliciousId);

    const actualEndpoints = await vi.importActual('../api/endpoints');
    await actualEndpoints.auditoriumApi.getById(maliciousId);
    await bookingApi.cancel(maliciousId);
    await notificationApi.markAsRead(maliciousId);
    await notificationApi.remove(maliciousId);
    await paymentApi.getReceipt(maliciousId);

    expect(getSpy).toHaveBeenCalledWith(`/auditoriums/viewAuditorium/${encoded}`);
    expect(putSpy).toHaveBeenCalledWith(`/bookings/cancel/${encoded}`);
    expect(patchSpy).toHaveBeenCalledWith(`/notifications/${encoded}`);
    expect(delSpy).toHaveBeenCalledWith(`/notifications/${encoded}`);
    expect(getSpy).toHaveBeenCalledWith(`/payments/${encoded}/receipt`, {
      params: { format: 'json' },
    });
  });
});

describe('LoginPage open-redirect protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLogin.mockResolvedValue({
      user: { name: 'Aarav', email: 'aarav@tmu.ac.in', role: 'student' },
    });
  });

  it.each([
    ['protocol-relative URL', '//evil.example/phish'],
    ['external HTTPS URL', 'https://evil.example/phish'],
    ['login route', '/login'],
    ['register route', '/register'],
  ])('ignores unsafe post-login redirect target (%s) and falls back to role dashboard', async (_label, unsafePath) => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/student/dashboard" element={<div>Student Dashboard</div>} />
      </Routes>,
      { initialEntries: [{ pathname: '/login', state: { from: { pathname: unsafePath } } }] }
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'aarav@tmu.ac.in' },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Student Dashboard')).toBeInTheDocument();
  });

  it('redirects to a safe internal path after successful login', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/student/my-bookings" element={<div>My Bookings Target</div>} />
      </Routes>,
      {
        initialEntries: [
          { pathname: '/login', state: { from: { pathname: '/student/my-bookings' } } },
        ],
      }
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'aarav@tmu.ac.in' },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('My Bookings Target')).toBeInTheDocument();
  });
});

describe('HomePage hero redesign regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the hero headline, 4 feature highlight cards, and omits removed trust indicators', async () => {
    mockGetAllAuditoriums.mockResolvedValueOnce({
      auditoriums: [
        {
          _id: 'aud-1',
          name: 'Main Auditorium',
          capacity: 500,
          basePrice: 3000,
          amenities: ['Air Conditioning'],
          images: ['https://res.cloudinary.com/demo/image/upload/v1/hall.jpg'],
        },
      ],
    });

    const { container } = renderWithProviders(<HomePage />);

    expect(
      screen.getByRole('heading', { name: /book campus auditoriums without the back-and-forth\./i })
    ).toBeInTheDocument();

    // 4 feature highlight cards kept
    expect(screen.getByRole('heading', { name: 'Real-Time Availability' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Secure Payments' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Smart Notifications' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Verified Receipts' })).toBeInTheDocument();

    // Removed trust indicator row must stay gone
    expect(screen.queryByText('Live Calendars')).not.toBeInTheDocument();
    expect(screen.queryByText('Secure & Reliable')).not.toBeInTheDocument();
    expect(screen.queryByText('Instant Confirmation')).not.toBeInTheDocument();

    // Hero background image receives Cloudinary optimization transforms
    await waitFor(() => {
      const heroImg = container.querySelector('section img[aria-hidden], section > div[aria-hidden="true"] img');
      expect(heroImg).not.toBeNull();
      expect(heroImg).toHaveAttribute(
        'src',
        'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1400,c_fill/v1/hall.jpg'
      );
    });
  });

  it('navigates to the selected auditorium detail page with date query when submitting search bar', async () => {
    mockGetAllAuditoriums.mockResolvedValueOnce({
      auditoriums: [
        {
          _id: 'aud-42',
          name: 'Seminar Hall B',
          capacity: 200,
          basePrice: 1500,
          amenities: [],
          images: [],
        },
      ],
    });

    renderWithProviders(
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auditoriums/:id" element={<div>Venue Detail View</div>} />
      </Routes>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^auditorium$/i })).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole('button', { name: /check availability/i }));

    expect(await screen.findByText('Venue Detail View')).toBeInTheDocument();
  });

  it('shows error state and retries when auditorium loading fails', async () => {
    mockGetAllAuditoriums.mockRejectedValueOnce({
      response: { data: { message: 'Temporary service failure.' } },
    });

    renderWithProviders(<HomePage />);

    expect(await screen.findByText('Temporary service failure.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});
