// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from '../src/app/App'
import { setCsrfToken } from '../src/shared/api/client'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  cleanup()
  setCsrfToken(null)
  vi.unstubAllGlobals()
})

describe('SPA authentication and board forms', () => {
  it('restores a session before showing the board list', async () => {
    const fetchMock = vi.fn((path: string) => {
      if (path === '/api/users/me')
        return Promise.resolve(
          json({
            user: { id: 1, name: 'User', email: 'u@example.test' },
            csrf_token: 'csrf',
          }),
        )
      if (path === '/api/boards') return Promise.resolve(json({ boards: [] }))
      throw new Error(`Unexpected ${path}`)
    })
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/boards']}>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Ваши доски')).toBeTruthy()
    expect(
      await screen.findByText(
        'Пока нет досок. Создайте первую, чтобы начать работу.',
      ),
    ).toBeTruthy()
  })

  it('registers then creates a board through the shared client', async () => {
    let boards: Array<{ id: number; title: string }> = []
    const fetchMock = vi.fn((path: string, options: RequestInit) => {
      if (path === '/api/users/me')
        return Promise.resolve(
          json({ message: 'Authentication required' }, 401),
        )
      if (path === '/api/auth/register')
        return Promise.resolve(
          json(
            {
              user: { id: 2, name: 'Nina', email: 'nina@example.test' },
              csrf_token: 'csrf',
            },
            201,
          ),
        )
      if (path === '/api/boards' && options.method === 'POST') {
        const title = JSON.parse(options.body as string).title as string
        boards = [...boards, { id: 3, title }]
        return Promise.resolve(json({ board: boards[0] }, 201))
      }
      if (path === '/api/boards') return Promise.resolve(json({ boards }))
      throw new Error(`Unexpected ${path}`)
    })
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>,
    )
    fireEvent.change(
      await screen.findByPlaceholderText('Как к вам обращаться'),
      { target: { value: 'Nina' } },
    )
    fireEvent.change(screen.getByPlaceholderText('name@example.com'), {
      target: { value: 'nina@example.test' },
    })
    fireEvent.change(screen.getByPlaceholderText('Не меньше 8 символов'), {
      target: { value: 'Password123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
    fireEvent.change(await screen.findByPlaceholderText('Название доски'), {
      target: { value: 'Sprint' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Создать' }))
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Sprint' })).toBeTruthy(),
    )
    const post = fetchMock.mock.calls.find(
      ([path, options]) => path === '/api/boards' && options.method === 'POST',
    )
    expect((post?.[1].headers as Headers).get('X-CSRF-Token')).toBe('csrf')
  })

  it('edits a card and reloads the saved server result', async () => {
    let card = {
      id: 8,
      board_id: 1,
      column_id: 4,
      title: 'Task',
      content: null,
      labels: [],
      due_date: null,
      position: 1,
    }
    const fetchMock = vi.fn((path: string, options: RequestInit) => {
      if (path === '/api/users/me')
        return Promise.resolve(
          json({
            user: { id: 1, name: 'User', email: 'u@example.test' },
            csrf_token: 'csrf',
          }),
        )
      if (path === '/api/boards/1')
        return Promise.resolve(json({ board: { id: 1, title: 'Board' } }))
      if (path === '/api/boards/1/columns')
        return Promise.resolve(
          json({
            columns: [{ id: 4, board_id: 1, title: 'Todo', position: 1 }],
          }),
        )
      if (path === '/api/boards/1/cards/8' && options.method === 'PATCH') {
        card = { ...card, ...JSON.parse(options.body as string) }
        return Promise.resolve(json({ card }))
      }
      if (path === '/api/boards/1/cards')
        return Promise.resolve(json({ cards: [card] }))
      throw new Error(`Unexpected ${path}`)
    })
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/boards/1']}>
        <App />
      </MemoryRouter>,
    )
    fireEvent.click(
      await screen.findByRole('button', { name: 'Открыть карточку Task' }),
    )
    fireEvent.change(screen.getByLabelText('Название'), {
      target: { value: 'Edited Task' },
    })
    fireEvent.change(screen.getByLabelText('Текст новой метки'), {
      target: { value: 'Ready' },
    })
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Добавить',
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Открыть карточку Edited Task' }),
      ).toBeTruthy(),
    )
    expect(screen.getByText('Ready')).toBeTruthy()
    expect(card.labels).toHaveLength(1)
  })

  it('loads weather on demand and shows a provider error', async () => {
    let fails = false
    const fetchMock = vi.fn((path: string) => {
      if (path === '/api/users/me')
        return Promise.resolve(
          json({
            user: { id: 1, name: 'User', email: 'u@example.test' },
            csrf_token: 'csrf',
          }),
        )
      if (path === '/api/boards') return Promise.resolve(json({ boards: [] }))
      if (path === '/api/weather?city=%D0%9A%D0%B8%D1%80%D0%BE%D0%B2') {
        return Promise.resolve(
          fails
            ? json({ message: 'Weather service unavailable' }, 502)
            : json({
                weather: {
                  city: 'Киров',
                  country: 'Россия',
                  temperature_c: 3.2,
                  humidity_percent: 70,
                  weather_code: 3,
                  observed_at: '2026-12-28T15:00',
                },
              }),
        )
      }
      throw new Error(`Unexpected ${path}`)
    })
    vi.stubGlobal('fetch', fetchMock)
    render(
      <MemoryRouter initialEntries={['/boards']}>
        <App />
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Показать' }))
    expect(await screen.findByText('3.2 °C')).toBeTruthy()
    fails = true
    fireEvent.click(screen.getByRole('button', { name: 'Показать' }))
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Не удалось получить прогноз погоды',
    )
  })
})
