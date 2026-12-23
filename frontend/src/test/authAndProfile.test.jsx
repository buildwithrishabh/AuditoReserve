import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RegisterPage from '../pages/auth/RegisterPage';
import ProfilePage from '../pages/shared/ProfilePage';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';

const mockRegister = vi.fn();
const mockLogout = vi.fn();
const mockForgetPassword = vi.fn();
const mockResendVerification = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Priya Sharma', email: 'priya@tmu.ac.in', role: 'student', isVerified: true },
    register: mockRegister,
    logout: mockLogout,
    isAuthenticated: true,
    isAdmin: false,
    isStudent: true,
  }),
}));

vi.mock('../api/endpoints', () => ({
  authApi: {
    forgetPassword: (...args) => mockForgetPassword(...args),
    resendVerification: (...args) => mockResendVerification(...args),
  },
}));

function renderWithProviders(ui) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('RegisterPage (regression: single password field + eye toggle)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not render a Confirm password input and toggles password visibility', () => {
    renderWithProviders(<RegisterPage />);

    expect(screen.queryByLabelText(/confirm password/i)).not.toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('validates required fields and short passwords without calling register API', async () => {
    renderWithProviders(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Priya Sharma' } });
    fireEvent.change(screen.getByLabelText(/university email/i), { target: { value: 'priya@tmu.ac.in' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: /create student account/i }));

    expect(await screen.findByText(/at least 6 characters/i)).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('submits trimmed details and transitions to email verification notice', async () => {
    mockRegister.mockResolvedValueOnce({ success: true });
    renderWithProviders(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: '  Priya Sharma  ' } });
    fireEvent.change(screen.getByLabelText(/university email/i), { target: { value: '  priya@tmu.ac.in  ' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /create student account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        name: 'Priya Sharma',
        email: 'priya@tmu.ac.in',
        password: 'secret123',
      });
    });

    expect(await screen.findByRole('heading', { name: /verify your email/i })).toBeInTheDocument();
    expect(screen.getByText('priya@tmu.ac.in')).toBeInTheDocument();
  });

  it('surfaces backend error message when registration fails', async () => {
    mockRegister.mockRejectedValueOnce({
      response: { data: { message: 'Email already registered.' } },
    });
    renderWithProviders(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Priya' } });
    fireEvent.change(screen.getByLabelText(/university email/i), { target: { value: 'priya@tmu.ac.in' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /create student account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered.');
  });
});

describe('ProfilePage (in-page reset password modal)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens an in-page modal and sends reset link without redirecting', async () => {
    mockForgetPassword.mockResolvedValueOnce({ success: true });
    renderWithProviders(<ProfilePage />);

    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(mockForgetPassword).toHaveBeenCalledWith('priya@tmu.ac.in');
    });

    expect(await screen.findByRole('heading', { name: /reset link sent/i })).toBeInTheDocument();
  });

  it('shows an inline alert inside the modal when the reset API fails', async () => {
    mockForgetPassword.mockRejectedValueOnce({
      response: { data: { message: 'Too many reset requests.' } },
    });
    renderWithProviders(<ProfilePage />);

    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    const dialog = screen.getByRole('dialog');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Too many reset requests.');
    expect(dialog).toBeInTheDocument();
  });
});
