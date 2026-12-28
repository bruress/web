import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { boardApi, type Board, type BoardColumn } from '../../../entities/board'
import { useAuth } from '../../../entities/session'
import { ApiError } from '../../../shared/api'
import './BoardPage.css'

export function BoardPage() {
  const { boardId: parameter } = useParams()
  const boardId = Number(parameter)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [board, setBoard] = useState<Board | null>(null)
  const [columns, setColumns] = useState<BoardColumn[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [addTitle, setAddTitle] = useState('')
  const [editingBoard, setEditingBoard] = useState(false)
  const [boardTitle, setBoardTitle] = useState('')
  const [boardMenu, setBoardMenu] = useState(false)
  const [columnMenu, setColumnMenu] = useState<number | null>(null)
  const [editingColumn, setEditingColumn] = useState<number | null>(null)
  const [columnTitle, setColumnTitle] = useState('')

  useEffect(() => {
    let active = true
    if (!Number.isInteger(boardId) || boardId <= 0) {
      setError('Неверный адрес доски')
      setLoading(false)
      return
    }
    Promise.all([boardApi.get(boardId), boardApi.columns(boardId)])
      .then(([loadedBoard, loadedColumns]) => {
        if (!active) return
        setBoard(loadedBoard)
        setBoardTitle(loadedBoard.title)
        setColumns(loadedColumns)
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof ApiError
              ? reason.message
              : 'Не удалось загрузить доску',
          )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [boardId])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? (reason.errors.title ?? reason.message)
          : 'Не удалось сохранить изменения',
      )
    } finally {
      setBusy(false)
    }
  }

  async function createColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!addTitle.trim()) return
    await run(async () => {
      const column = await boardApi.createColumn(boardId, addTitle.trim())
      setColumns((current) => [...current, column])
      setAddTitle('')
    })
  }

  async function renameBoard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await run(async () => {
      const updated = await boardApi.update(boardId, boardTitle.trim())
      setBoard(updated)
      setEditingBoard(false)
    })
  }

  async function removeBoard() {
    if (
      !board ||
      !window.confirm(`Удалить доску «${board.title}» со всем содержимым?`)
    )
      return
    await run(async () => {
      await boardApi.delete(boardId)
      navigate('/boards', { replace: true })
    })
  }

  async function renameColumn(
    event: FormEvent<HTMLFormElement>,
    columnId: number,
  ) {
    event.preventDefault()
    await run(async () => {
      const updated = await boardApi.updateColumn(
        boardId,
        columnId,
        columnTitle.trim(),
      )
      setColumns((current) =>
        current.map((item) => (item.id === columnId ? updated : item)),
      )
      setEditingColumn(null)
    })
  }

  async function removeColumn(column: BoardColumn) {
    if (
      !window.confirm(`Удалить колонку «${column.title}» со всеми карточками?`)
    )
      return
    await run(async () => {
      await boardApi.deleteColumn(boardId, column.id)
      setColumns(await boardApi.columns(boardId))
      setColumnMenu(null)
    })
  }

  async function moveColumn(columnId: number, direction: 'left' | 'right') {
    await run(async () => {
      setColumns(await boardApi.moveColumn(boardId, columnId, direction))
      setColumnMenu(null)
    })
  }

  async function signOut() {
    await run(async () => {
      await logout()
      navigate('/login', { replace: true })
    })
  }

  return (
    <main className="trello-screen">
      <nav className="trello-global-bar" aria-label="Главная навигация">
        <div className="trello-global-left">
          <Link
            to="/boards"
            className="trello-nav-square"
            aria-label="Все доски"
          >
            ⌂
          </Link>
          <Link to="/boards" className="trello-nav-boards">
            <span>▣</span> Boards
          </Link>
          <span className="trello-nav-search" aria-hidden="true">
            ⌕
          </span>
        </div>
        <span className="trello-wordmark" aria-label="Trello">
          Trello
        </span>
        <div className="trello-global-right">
          <span aria-hidden="true">＋</span>
          <span aria-hidden="true">ⓘ</span>
          <span aria-hidden="true">♧</span>
          <button
            type="button"
            className="trello-avatar"
            onClick={signOut}
            title="Выйти"
          >
            {user?.name.slice(0, 1).toUpperCase()}
          </button>
        </div>
      </nav>

      <div className="trello-board-toolbar">
        <div className="trello-toolbar-left">
          {editingBoard ? (
            <form onSubmit={renameBoard} className="trello-title-form">
              <input
                value={boardTitle}
                onChange={(event) => setBoardTitle(event.target.value)}
                maxLength={255}
                autoFocus
                aria-label="Название доски"
              />
              <button type="submit" disabled={busy}>
                ✓
              </button>
              <button type="button" onClick={() => setEditingBoard(false)}>
                ×
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="trello-board-title"
              onClick={() => setEditingBoard(true)}
              title="Переименовать доску"
            >
              {board?.title ?? (loading ? 'Загрузка…' : 'Доска')}
            </button>
          )}
          <span className="trello-toolbar-divider" />
          <span className="trello-toolbar-item" title="Добавить в избранное">
            ☆
          </span>
          <span className="trello-toolbar-divider" />
          <span className="trello-toolbar-item">▣</span>
          <span className="trello-toolbar-item trello-private">♙ Private</span>
          <span className="trello-toolbar-divider" />
          <span className="trello-avatar trello-board-avatar">
            {user?.name.slice(0, 1).toUpperCase()}
          </span>
        </div>
        <div className="trello-toolbar-right">
          <button type="button" onClick={() => setBoardMenu(!boardMenu)}>
            ☷ Show Menu
          </button>
          {boardMenu && (
            <div className="trello-board-menu">
              <button
                type="button"
                onClick={() => {
                  setEditingBoard(true)
                  setBoardMenu(false)
                }}
              >
                Переименовать
              </button>
              <button type="button" onClick={removeBoard} disabled={busy}>
                Удалить доску
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="trello-error" role="alert">
          {error}
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Закрыть сообщение"
          >
            ×
          </button>
        </div>
      )}
      {loading ? (
        <div className="trello-loading">Загружаем доску…</div>
      ) : board ? (
        <div className="trello-lists" aria-label="Колонки доски">
          {columns.map((column, index) => (
            <section key={column.id} className="trello-list">
              <div className="trello-list-header">
                {editingColumn === column.id ? (
                  <form
                    onSubmit={(event) => renameColumn(event, column.id)}
                    className="trello-list-title-form"
                  >
                    <input
                      value={columnTitle}
                      onChange={(event) => setColumnTitle(event.target.value)}
                      maxLength={255}
                      autoFocus
                      aria-label="Название колонки"
                    />
                    <button type="submit" disabled={busy}>
                      ✓
                    </button>
                  </form>
                ) : (
                  <h2>{column.title}</h2>
                )}
                <button
                  type="button"
                  className="trello-list-more"
                  aria-label={`Действия с колонкой ${column.title}`}
                  onClick={() =>
                    setColumnMenu(columnMenu === column.id ? null : column.id)
                  }
                >
                  ⋯
                </button>
                {columnMenu === column.id && (
                  <div className="trello-list-menu">
                    <button
                      type="button"
                      onClick={() => moveColumn(column.id, 'left')}
                      disabled={busy || index === 0}
                    >
                      ← Влево
                    </button>
                    <button
                      type="button"
                      onClick={() => moveColumn(column.id, 'right')}
                      disabled={busy || index === columns.length - 1}
                    >
                      → Вправо
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingColumn(column.id)
                        setColumnTitle(column.title)
                        setColumnMenu(null)
                      }}
                    >
                      Переименовать
                    </button>
                    <button
                      type="button"
                      onClick={() => removeColumn(column)}
                      disabled={busy}
                    >
                      Удалить
                    </button>
                  </div>
                )}
              </div>
              <div
                className="trello-list-content"
                aria-label={`Карточки колонки ${column.title}`}
              />
            </section>
          ))}
          <form onSubmit={createColumn} className="trello-add-list">
            <label htmlFor="trello-new-list">＋ Добавить колонку</label>
            <input
              id="trello-new-list"
              value={addTitle}
              onChange={(event) => setAddTitle(event.target.value)}
              placeholder="Название колонки"
              maxLength={255}
              required
            />
            <button type="submit" disabled={busy || !addTitle.trim()}>
              Добавить
            </button>
          </form>
        </div>
      ) : (
        <div className="trello-loading">
          <p>Доска недоступна.</p>
          <Link to="/boards">Вернуться к доскам</Link>
        </div>
      )}
    </main>
  )
}
