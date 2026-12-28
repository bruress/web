import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { boardApi, type Board } from '../../../entities/board'
import { useAuth } from '../../../entities/session'
import { ApiError } from '../../../shared/api'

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

  return (
    <main className="workspace-screen">
      <header className="workspace-header">
        <div className="workspace-logo">
          <span className="auth-brand-mark" aria-hidden="true">
            <i />
            <i />
          </span>
          Kanban
        </div>
        <div className="workspace-user">
          <span>{user?.name}</span>
          <button type="button" onClick={signOut}>
            Выйти
          </button>
        </div>
      </header>
      <section className="workspace-content">
        <div className="boards-heading">
          <div>
            <p>Рабочее пространство</p>
            <h1>Ваши доски</h1>
          </div>
        </div>
        {error && (
          <p role="alert" className="workspace-error">
            {error}
          </p>
        )}
        <div className="boards-grid">
          {loading && <p>Загружаем доски…</p>}
          {!loading && boards.length === 0 && (
            <p className="boards-empty">
              Пока нет досок. Создайте первую, чтобы начать работу.
            </p>
          )}
          {boards.map((board, index) => (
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
                  <Link to={`/boards/${board.id}`} className="board-tile-title">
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
    </main>
  )
}
