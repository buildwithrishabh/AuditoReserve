import { describe, it, expect, beforeEach, vi } from 'vitest'
import { api, setAccessToken, getAccessToken, getError } from './api'

describe('Unit: api.js token storage, interceptors & getError', () => {
  beforeEach(() => {
    setAccessToken(null)
    localStorage.clear()
    sessionStorage.clear()
    api.defaults.adapter = undefined
  })

  describe('in-memory access token storage', () => {
    it('stores token in memory without persisting to localStorage or sessionStorage', () => {
      setAccessToken('jwt-secret-123')

      expect(getAccessToken()).toBe('jwt-secret-123')
      expect(localStorage.length).toBe(0)
      expect(sessionStorage.length).toBe(0)
    })

    it.each([null, undefined, ''])('normalizes %j to null', (val) => {
      setAccessToken('initial')
      setAccessToken(val)
      expect(getAccessToken()).toBeNull()
    })
  })

  describe('request interceptor', () => {
    const requestHandler = api.interceptors.request.handlers[0].fulfilled

    it('attaches Bearer Authorization header when access token is present', () => {
      setAccessToken('abc.def.ghi')
      const config = requestHandler({ headers: {} })
      expect(config.headers.Authorization).toBe('Bearer abc.def.ghi')
    })

    it('omits Authorization header when access token is null', () => {
      const config = requestHandler({ headers: {} })
      expect(config.headers.Authorization).toBeUndefined()
    })
  })

  describe('response interceptor (401 refresh flow)', () => {
    it('refreshes token once on 401 and retries the original request with new token', async () => {
      setAccessToken('expired-token')
      const calls = []

      api.defaults.adapter = async (config) => {
        calls.push({ url: config.url, auth: config.headers?.Authorization })
        if (config.url === '/auth/refresh') {
          return {
            status: 200,
            statusText: 'OK',
            headers: {},
            config,
            data: { accessToken: 'fresh-token' },
          }
        }
        if (config.url === '/bookings/my-bookings' && !config._retried) {
          const err = new Error('Unauthorized')
          err.config = config
          err.response = { status: 401, data: { message: 'Token expired' } }
          throw err
        }
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          data: { ok: true },
        }
      }

      const res = await api.get('/bookings/my-bookings')

      expect(res.data).toEqual({ ok: true })
      expect(getAccessToken()).toBe('fresh-token')
      expect(calls.filter((c) => c.url === '/auth/refresh')).toHaveLength(1)
      expect(calls[calls.length - 1].auth).toBe('Bearer fresh-token')
    })

    it('deduplicates concurrent 401 responses into a single /auth/refresh call', async () => {
      let refreshCalls = 0
      api.defaults.adapter = async (config) => {
        if (config.url === '/auth/refresh') {
          refreshCalls += 1
          await new Promise((resolve) => setTimeout(resolve, 10))
          return {
            status: 200,
            statusText: 'OK',
            headers: {},
            config,
            data: { accessToken: 'shared-new-token' },
          }
        }
        if (!config._retried) {
          const err = new Error('Unauthorized')
          err.config = config
          err.response = { status: 401, data: {} }
          throw err
        }
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          data: { url: config.url },
        }
      }

      const [r1, r2] = await Promise.all([
        api.get('/auditoriums/1'),
        api.get('/auditoriums/2'),
      ])

      expect(refreshCalls).toBe(1)
      expect(r1.data).toEqual({ url: '/auditoriums/1' })
      expect(r2.data).toEqual({ url: '/auditoriums/2' })
    })

    it('clears token and rejects when /auth/refresh fails', async () => {
      setAccessToken('stale-token')
      api.defaults.adapter = async (config) => {
        const err = new Error('Unauthorized')
        err.config = config
        err.response = { status: 401, data: { message: 'Refresh expired' } }
        throw err
      }

      await expect(api.get('/auth/me')).rejects.toThrow()
      expect(getAccessToken()).toBeNull()
    })

    it.each([
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/forget-password',
      '/auth/reset-password/tok123',
    ])('does not attempt refresh on 401 from auth bypass route %s', async (url) => {
      const refreshSpy = vi.spyOn(api, 'post')
      api.defaults.adapter = async (config) => {
        const err = new Error('Unauthorized')
        err.config = config
        err.response = { status: 401, data: { message: 'Invalid credentials' } }
        throw err
      }

      await expect(api.get(url)).rejects.toThrow()
      expect(refreshSpy).not.toHaveBeenCalledWith('/auth/refresh')
    })

    it.each([400, 403, 404, 500])(
      'passes non-401 error (%i) straight through without refreshing',
      async (status) => {
        const refreshSpy = vi.spyOn(api, 'post')
        api.defaults.adapter = async (config) => {
          const err = new Error(`HTTP ${status}`)
          err.config = config
          err.response = { status, data: { message: `Error ${status}` } }
          throw err
        }

        await expect(api.get('/bookings/my-bookings')).rejects.toThrow(`HTTP ${status}`)
        expect(refreshSpy).not.toHaveBeenCalledWith('/auth/refresh')
      }
    )
  })

  describe('getError helper', () => {
    it('returns backend response message when available', () => {
      expect(getError({ response: { data: { message: 'Slot unavailable' } } })).toBe(
        'Slot unavailable'
      )
    })

    it('returns friendly network message when response is missing', () => {
      expect(getError({ message: 'Network Error' })).toContain(
        'Unable to reach backend server'
      )
      expect(getError({})).toContain('Unable to reach backend server')
    })

    it('falls back to error.message when response exists without message', () => {
      expect(getError({ response: { data: {} }, message: 'Request failed' })).toBe(
        'Request failed'
      )
    })

    it('falls back to generic message when error has response but no message', () => {
      expect(getError({ response: { data: {} } })).toBe(
        'Something went wrong. Please try again.'
      )
    })
  })
})
