import { useEffect, useState, type DragEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  boardApi,
  type Board,
  type BoardColumn,
  type Card,
  type CardLabel,
  type LabelColor,
} from '../../../entities/board'
import { useAuth } from '../../../entities/session'
import { ApiError } from '../../../shared/api'
import './BoardPage.css'

const labelColors: LabelColor[] = [
  'green',
  'yellow',
  'orange',
  'red',
  'purple',
  'blue',
  'cyan',
  'pink',
]

function displayDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function BoardPage() {
  const { boardId: parameter } = useParams()
  const boardId = Number(parameter)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [board, setBoard] = useState<Board | null>(null)
  const [columns, setColumns] = useState<BoardColumn[]>([])
  const [cards, setCards] = useState<Card[]>([])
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
  const [addingTo, setAddingTo] = useState<number | null>(null)
  const [newCardTitle, setNewCardTitle] = useState('')
  const [newCardContent, setNewCardContent] = useState('')
  const [selectedCard, setSelectedCard] = useState<Card | null>(null)
  const [cardTitle, setCardTitle] = useState('')
  const [cardContent, setCardContent] = useState('')
  const [cardColumnId, setCardColumnId] = useState(0)
  const [cardLabels, setCardLabels] = useState<CardLabel[]>([])
  const [cardDueDate, setCardDueDate] = useState('')
  const [labelText, setLabelText] = useState('')
  const [labelColor, setLabelColor] = useState<LabelColor>('cyan')

  useEffect(() => {
    let active = true
    if (!Number.isInteger(boardId) || boardId <= 0) {
      setError('Неверный адрес доски')
      setLoading(false)
      return
    }
    Promise.all([
      boardApi.get(boardId),
      boardApi.columns(boardId),
      boardApi.cards(boardId),
    ])
      .then(([loadedBoard, loadedColumns, loadedCards]) => {
        if (!active) return
        setBoard(loadedBoard)
        setBoardTitle(loadedBoard.title)
        setColumns(loadedColumns)
        setCards(loadedCards)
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
      setCards((current) =>
        current.filter((card) => card.column_id !== column.id),
      )
      setColumnMenu(null)
    })
  }

  async function moveColumn(columnId: number, direction: 'left' | 'right') {
    await run(async () => {
      setColumns(await boardApi.moveColumn(boardId, columnId, direction))
      setColumnMenu(null)
    })
  }

  async function createCard(
    event: FormEvent<HTMLFormElement>,
    columnId: number,
  ) {
    event.preventDefault()
    if (!newCardTitle.trim()) return
    await run(async () => {
      const card = await boardApi.createCard(
        boardId,
        columnId,
        newCardTitle.trim(),
        newCardContent.trim() || null,
      )
      setCards((current) => [...current, card])
      setNewCardTitle('')
      setNewCardContent('')
      setAddingTo(null)
    })
  }

  function openCard(card: Card) {
    setSelectedCard(card)
    setCardTitle(card.title)
    setCardContent(card.content ?? '')
    setCardColumnId(card.column_id)
    setCardLabels(card.labels)
    setCardDueDate(card.due_date ?? '')
    setLabelText('')
  }

  function addLabel() {
    if (!labelText.trim() || cardLabels.length >= 5) return
    setCardLabels((current) => [
      ...current,
      { text: labelText.trim(), color: labelColor },
    ])
    setLabelText('')
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedCard) return
    await run(async () => {
      await boardApi.updateCard(boardId, selectedCard.id, {
        title: cardTitle.trim(),
        content: cardContent.trim() || null,
        column_id: cardColumnId,
        labels: cardLabels,
        due_date: cardDueDate || null,
      })
      setCards(await boardApi.cards(boardId))
      setSelectedCard(null)
    })
  }

  async function removeCard() {
    if (
      !selectedCard ||
      !window.confirm(`Удалить карточку «${selectedCard.title}»?`)
    )
      return
    await run(async () => {
      await boardApi.deleteCard(boardId, selectedCard.id)
      setCards(await boardApi.cards(boardId))
      setSelectedCard(null)
    })
  }

  async function dropCard(event: DragEvent<HTMLDivElement>, columnId: number) {
    event.preventDefault()
    const cardId = Number(event.dataTransfer.getData('text/plain'))
    const card = cards.find((item) => item.id === cardId)
    if (!card || card.column_id === columnId) return
    await run(async () => {
      await boardApi.updateCard(boardId, cardId, { column_id: columnId })
      setCards(await boardApi.cards(boardId))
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
          <span className="trello-wordmark-icon" aria-hidden="true">
            <i />
            <i />
          </span>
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
          <span className="trello-toolbar-item trello-workspace">
            ▣ Мои доски
          </span>
          <span className="trello-toolbar-item trello-private">♙ Private</span>
          <span className="trello-toolbar-divider" />
          <span className="trello-avatar trello-board-avatar">
            {user?.name.slice(0, 1).toUpperCase()}
          </span>
          <button
            type="button"
            className="trello-invite"
            disabled
            title="Совместная работа пока недоступна"
          >
            Invite
          </button>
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
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => dropCard(event, column.id)}
              >
                {cards
                  .filter((card) => card.column_id === column.id)
                  .map((card) => (
                    <button
                      type="button"
                      key={card.id}
                      className="trello-card"
                      draggable
                      onDragStart={(event) =>
                        event.dataTransfer.setData(
                          'text/plain',
                          String(card.id),
                        )
                      }
                      onClick={() => openCard(card)}
                      aria-label={`Открыть карточку ${card.title}`}
                    >
                      {card.labels.length > 0 && (
                        <span className="trello-card-labels">
                          {card.labels.map((label, labelIndex) => (
                            <span
                              key={`${label.text}-${labelIndex}`}
                              className={`trello-label trello-label-${label.color}`}
                            >
                              {label.text}
                            </span>
                          ))}
                        </span>
                      )}
                      <span className="trello-card-title">{card.title}</span>
                      {card.content && (
                        <span className="trello-card-description">
                          {card.content}
                        </span>
                      )}
                      <span className="trello-card-meta" aria-hidden="true">
                        <span>☰</span>
                        {card.due_date && (
                          <span className="trello-due-badge">
                            ▣ {displayDate(card.due_date)}
                          </span>
                        )}
                        <span className="trello-card-avatar">
                          {user?.name.slice(0, 1).toUpperCase()}
                        </span>
                      </span>
                    </button>
                  ))}
                {addingTo === column.id ? (
                  <form
                    onSubmit={(event) => createCard(event, column.id)}
                    className="trello-card-form"
                  >
                    <textarea
                      value={newCardTitle}
                      onChange={(event) => setNewCardTitle(event.target.value)}
                      placeholder="Название карточки"
                      maxLength={255}
                      required
                      autoFocus
                    />
                    <textarea
                      value={newCardContent}
                      onChange={(event) =>
                        setNewCardContent(event.target.value)
                      }
                      placeholder="Описание (необязательно)"
                      maxLength={10000}
                    />
                    <div>
                      <button
                        type="submit"
                        disabled={busy || !newCardTitle.trim()}
                      >
                        Добавить карточку
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingTo(null)}
                        aria-label="Отмена"
                      >
                        ×
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="trello-add-card"
                    onClick={() => {
                      setAddingTo(column.id)
                      setNewCardTitle('')
                      setNewCardContent('')
                    }}
                  >
                    ＋ Add another card
                  </button>
                )}
              </div>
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
      {selectedCard && (
        <div
          className="trello-modal-backdrop"
          role="presentation"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="trello-card-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Редактировать карточку"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="trello-modal-close"
              onClick={() => setSelectedCard(null)}
              aria-label="Закрыть"
            >
              ×
            </button>
            <form onSubmit={saveCard}>
              <label>
                Название
                <input
                  value={cardTitle}
                  onChange={(event) => setCardTitle(event.target.value)}
                  maxLength={255}
                  required
                  autoFocus
                />
              </label>
              <label>
                Описание
                <textarea
                  value={cardContent}
                  onChange={(event) => setCardContent(event.target.value)}
                  maxLength={10000}
                  rows={5}
                />
              </label>
              <label>
                Колонка
                <select
                  value={cardColumnId}
                  onChange={(event) =>
                    setCardColumnId(Number(event.target.value))
                  }
                >
                  {columns.map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Срок исполнения
                <input
                  type="date"
                  value={cardDueDate}
                  onChange={(event) => setCardDueDate(event.target.value)}
                />
              </label>
              <fieldset className="trello-label-editor">
                <legend>Метки</legend>
                <div className="trello-label-editor-list">
                  {cardLabels.map((label, index) => (
                    <span
                      key={`${label.text}-${index}`}
                      className={`trello-label trello-label-${label.color}`}
                    >
                      {label.text}
                      <button
                        type="button"
                        onClick={() =>
                          setCardLabels((current) =>
                            current.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          )
                        }
                        aria-label={`Удалить метку ${label.text}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="trello-label-editor-add">
                  <input
                    value={labelText}
                    onChange={(event) => setLabelText(event.target.value)}
                    maxLength={40}
                    placeholder="Текст метки"
                    aria-label="Текст новой метки"
                  />
                  <select
                    value={labelColor}
                    onChange={(event) =>
                      setLabelColor(event.target.value as LabelColor)
                    }
                    aria-label="Цвет новой метки"
                  >
                    {labelColors.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addLabel}
                    disabled={!labelText.trim() || cardLabels.length >= 5}
                  >
                    Добавить
                  </button>
                </div>
              </fieldset>
              <div className="trello-modal-actions">
                <button type="submit" disabled={busy || !cardTitle.trim()}>
                  Сохранить
                </button>
                <button type="button" onClick={removeCard} disabled={busy}>
                  Удалить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
