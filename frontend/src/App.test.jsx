import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const mockApiGet = vi.fn()
const mockApiPost = vi.fn()
const mockApiPut = vi.fn()
const mockApiDelete = vi.fn()
let tokenStore = null

vi.mock('./api', () => ({
  api: {
    get: (...args) => mockApiGet(...args),
    post: (...args) => mockApiPost(...args),
    put: (...args) => mockApiPut(...args),
    delete: (...args) => mockApiDelete(...args),
  },
  setAccessToken: (t) => {
    tokenStore = t || null
  },
  getAccessToken: () => tokenStore,
  getError: (e) => e?.response?.data?.message || e?.message || 'Something went wrong.',
}))

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    disconnect: vi.fn(),
  })),
}))

import App from './App.jsx'

function renderAt(initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('Integration: App auth, verification & route guards', () => {
  beforeEach(() => {
    tokenStore = null
    mockApiGet.mockReset()
    mockApiPost.mockReset()
    mockApiPut.mockReset()
    mockApiDelete.mockReset()

    // Default unauthenticated /auth/refresh and empty auditorium catalog
    mockApiPost.mockImplementation(async (url) => {
      if (url === '/auth/refresh') {
        const err = new Error('Unauthorized')
        err.response = { status: 401, data: { message: 'No session' } }
        throw err
      }
      return { data: {} }
    })
    mockApiGet.mockImplementation(async (url) => {
      if (url === '/auditoriums/viewAllAuditoriums') {
        return { data: { auditoriums: [] } }
      }
      if (url === '/notifications/unread-count') {
        return { data: { count: 0 } }
      }
      if (url.startsWith('/bookings/')) {
        return { data: { bookings: [], pagination: { page: 1, totalPages: 1, total: 0 } } }
      }
      return { data: {} }
    })
  })

  it('renders login dialog and signs a student in to /student/dashboard', async () => {
    const user = userEvent.setup()
    mockApiPost.mockImplementation(async (url, body) => {
      if (url === '/auth/login') {
        expect(body).toEqual({ email: 'alice@tmu.ac.in', password: 'password123' })
        return {
          data: {
            accessToken: 'student-token',
            user: { _id: 'u1', name: 'Alice', email: 'alice@tmu.ac.in', role: 'student' },
          },
        }
      }
      const err = new Error('Unauthorized')
      err.response = { status: 401 }
      throw err
    })

    renderAt('/login')

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Sign in to AuditoReserve')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/university email/i), 'alice@tmu.ac.in')
    await user.type(screen.getByLabelText(/^password$/i), 'password123')
    await user.click(
      screen.getAllByRole('button', { name: /sign in/i }).find((btn) => btn.type === 'submit')
    )

    await waitFor(() => {
      expect(tokenStore).toBe('student-token')
    })
    expect(await screen.findByText('Student Workspace')).toBeInTheDocument()
  })

  it('shows backend error message when login fails', async () => {
    const user = userEvent.setup()
    mockApiPost.mockImplementation(async (url) => {
      if (url === '/auth/login') {
        const err = new Error('Request failed')
        err.response = { status: 401, data: { message: 'Invalid email or password' } }
        throw err
      }
      const err = new Error('Unauthorized')
      err.response = { status: 401 }
      throw err
    })

    renderAt('/login')

    await user.type(screen.getByLabelText(/university email/i), 'bad@tmu.ac.in')
    await user.type(screen.getByLabelText(/^password$/i), 'wrong')
    await user.click(
      screen.getAllByRole('button', { name: /sign in/i }).find((btn) => btn.type === 'submit')
    )

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument()
    expect(tokenStore).toBeNull()
  })

  it('renders /verify-email missing-token state when query token is absent', async () => {
    renderAt('/verify-email')
    expect(await screen.findByText('Verification token missing')).toBeInTheDocument()
  })

  it('renders /verify-email success state when token is valid', async () => {
    mockApiGet.mockImplementation(async (url, opts) => {
      if (url === '/auth/verify-email') {
        expect(opts).toEqual({ params: { token: 'good-tok' } })
        return { data: { success: true } }
      }
      return { data: {} }
    })

    renderAt('/verify-email?token=good-tok')
    expect(await screen.findByText('Email verified successfully')).toBeInTheDocument()
  })

  it('renders /verify-email error state when token is expired or invalid', async () => {
    mockApiGet.mockImplementation(async (url) => {
      if (url === '/auth/verify-email') {
        const err = new Error('Bad token')
        err.response = { status: 400, data: { message: 'Token has expired' } }
        throw err
      }
      return { data: {} }
    })

    renderAt('/verify-email?token=expired-tok')
    expect(await screen.findByText('Verification link expired or invalid')).toBeInTheDocument()
    expect(screen.getByText('Token has expired')).toBeInTheDocument()
  })

  it('redirects unauthenticated users from /student/dashboard to /login', async () => {
    renderAt('/student/dashboard')
    expect(await screen.findByText('Sign in to AuditoReserve')).toBeInTheDocument()
  })

  it('redirects authenticated student away from /admin/dashboard to /student/dashboard', async () => {
    mockApiPost.mockImplementation(async (url) => {
      if (url === '/auth/refresh') {
        return {
          data: {
            accessToken: 'stu-tok',
            user: { _id: 'u1', name: 'Student User', email: 's@tmu.ac.in', role: 'student' },
          },
        }
      }
      return { data: {} }
    })

    renderAt('/admin/dashboard')
    expect(await screen.findByText('Student Workspace')).toBeInTheDocument()
    expect(screen.queryByText('Admin Workspace')).not.toBeInTheDocument()
  })
})
