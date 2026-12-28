// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request, setCsrfToken } from '../src/shared/api/client'

afterEach(() => {
  setCsrfToken(null)
  vi.unstubAllGlobals()
})

describe('shared API client', () => {
  it('sends cookies, JSON and CSRF on changes', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
      )
    vi.stubGlobal('fetch', fetchMock)
    setCsrfToken('csrf-test')
    await request('/api/boards', { method: 'POST', body: { title: 'Board' } })
    const [path, options] = fetchMock.mock.calls[0]
    expect(path).toBe('/api/boards')
    expect(options.credentials).toBe('include')
    expect(options.headers.get('X-CSRF-Token')).toBe('csrf-test')
    expect(options.body).toBe('{"title":"Board"}')
  })

  it('preserves validation errors and handles network failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            message: 'Invalid',
            errors: { title: 'Required' },
          }),
          { status: 422 },
        ),
      ),
    )
    await expect(request('/api/boards')).rejects.toMatchObject({
      status: 422,
      errors: { title: 'Required' },
    })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await expect(request('/api/boards')).rejects.toBeInstanceOf(ApiError)
    await expect(request('/api/boards')).rejects.toMatchObject({ status: 0 })
  })
})
