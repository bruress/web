import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { boardApi, type Board } from '../../../entities/board'
import { useAuth } from '../../../entities/session'
import { ApiError, weatherApi, type Weather } from '../../../shared/api'
import { GlobalHeader } from '../../../shared/ui/GlobalHeader'
import { Icon } from '../../../shared/ui/Icon'

export function BoardsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [city, setCity] = useState('Киров')
  const [weather, setWeather] = useState<Weather | null>(null)
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [weatherError, setWeatherError] = useState('')
  const [search, setSearch] = useState('')
  const newBoardInput = useRef<HTMLInputElement>(null)
  const filteredBoards = boards.filter((board) =>
    board.title.toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()),
  )

  useEffect(() => {
    let active = true
    boardApi
      .list()
      .then((items) => {
        if (active) setBoards(items)
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof ApiError
              ? reason.message
              : 'Не удалось загрузить доски',
          )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    setError('')
    try {
      const board = await boardApi.create(title.trim())
      setBoards((current) => [...current, board])
      setTitle('')
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? (reason.errors.title ?? reason.message)
          : 'Не удалось создать доску',
      )
    } finally {
      setBusy(false)
    }
  }

  async function rename(event: FormEvent<HTMLFormElement>, boardId: number) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const board = await boardApi.update(boardId, editTitle.trim())
      setBoards((current) =>
        current.map((item) => (item.id === boardId ? board : item)),
      )
      setEditingId(null)
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? (reason.errors.title ?? reason.message)
          : 'Не удалось изменить доску',
      )
    } finally {
      setBusy(false)
    }
  }

  async function remove(board: Board) {
    if (
      !window.confirm(
        `Удалить доску «${board.title}» со всеми колонками и карточками?`,
      )
    )
      return
    setBusy(true)
    setError('')
    try {
      await boardApi.delete(board.id)
      setBoards((current) => current.filter((item) => item.id !== board.id))
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? reason.message
          : 'Не удалось удалить доску',
      )
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setError('Не удалось выйти. Попробуйте ещё раз.')
    }
  }

  async function loadWeather(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (city.trim().length < 2) return
    setWeatherLoading(true)
    setWeatherError('')
    setWeather(null)
    try {
      setWeather(await weatherApi.current(city.trim()))
    } catch (reason) {
      setWeatherError(
        reason instanceof ApiError && reason.status === 404
          ? 'Город не найден'
          : 'Не удалось получить прогноз погоды',
      )
    } finally {
      setWeatherLoading(false)
    }
  }

  return (
    <main className="workspace-screen">
      <GlobalHeader
        search={search}
        onSearchChange={setSearch}
        onCreate={() => {
          newBoardInput.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          })
          newBoardInput.current?.focus()
        }}
        userName={user?.name}
        onLogout={signOut}
      />
      <div className="workspace-layout">
        <aside className="workspace-sidebar" aria-label="Навигация по доскам">
          <div className="workspace-sidebar-title">
            <Icon name="board" size={18} /> Рабочее пространство
          </div>
          <p className="workspace-sidebar-heading">Навигация</p>
          <Link to="/boards" className="workspace-sidebar-link active">
            <Icon name="grid" size={17} /> Все доски
          </Link>
          <p className="workspace-sidebar-heading">Мои доски</p>
          {boards.map((board) => (
            <Link
              key={board.id}
              to={`/boards/${board.id}`}
              className="workspace-sidebar-link"
            >
              <span className="workspace-sidebar-board-mark" />
              <span>{board.title}</span>
            </Link>
          ))}
        </aside>
        <section className="workspace-content">
          <div className="boards-heading">
            <div>
              <p>Рабочее пространство</p>
              <h1>Ваши доски</h1>
            </div>
            <span className="boards-heading-count">
              {boards.length} {boards.length === 1 ? 'доска' : 'досок'}
            </span>
          </div>
          <section className="weather-widget" aria-label="Погода">
            <form onSubmit={loadWeather}>
              <label htmlFor="weather-city">Погода в городе</label>
              <input
                id="weather-city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                minLength={2}
                maxLength={80}
                required
              />
              <button
                type="submit"
                disabled={weatherLoading || city.trim().length < 2}
              >
                {weatherLoading ? 'Загрузка…' : 'Показать'}
              </button>
            </form>
            {weatherError && <p role="alert">{weatherError}</p>}
            {weather && (
              <p className="weather-result">
                <strong>
                  {weather.city}, {weather.country}
                </strong>
                <span>{weather.temperature_c.toFixed(1)} °C</span>
                <span>Влажность {weather.humidity_percent}%</span>
              </p>
            )}
          </section>
          {error && (
            <p role="alert" className="workspace-error">
              {error}
            </p>
          )}
          <div className="boards-grid">
            {loading && <p>Загружаем доски…</p>}
            {!loading && filteredBoards.length === 0 && (
              <p className="boards-empty">
                {search
                  ? 'По запросу досок не найдено.'
                  : 'Пока нет досок. Создайте первую, чтобы начать работу.'}
              </p>
            )}
            {filteredBoards.map((board, index) => (
              <article
                key={board.id}
                className={`board-tile board-tile-${index % 4}`}
              >
                {editingId === board.id ? (
                  <form
                    onSubmit={(event) => rename(event, board.id)}
                    className="board-tile-edit"
                  >
                    <input
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      maxLength={255}
                      autoFocus
                      aria-label="Новое название доски"
                    />
                    <div>
                      <button type="submit" disabled={busy}>
                        Сохранить
                      </button>
                      <button type="button" onClick={() => setEditingId(null)}>
                        Отмена
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <Link
                      to={`/boards/${board.id}`}
                      className="board-tile-title"
                    >
                      {board.title}
                    </Link>
                    <div className="board-tile-actions">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setEditingId(board.id)
                          setEditTitle(board.title)
                        }}
                        aria-label={`Переименовать ${board.title}`}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => remove(board)}
                        aria-label={`Удалить ${board.title}`}
                      >
                        ×
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
            <form onSubmit={create} className="new-board-tile">
              <label htmlFor="new-board-title">Создать доску</label>
              <input
                id="new-board-title"
                ref={newBoardInput}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Название доски"
                maxLength={255}
                required
              />
              <button type="submit" disabled={busy || !title.trim()}>
                Создать
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  )
}
