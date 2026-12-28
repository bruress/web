import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react'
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
import { GlobalHeader } from '../../../shared/ui/GlobalHeader'
import { Icon } from '../../../shared/ui/Icon'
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
  const [allBoards, setAllBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [addTitle, setAddTitle] = useState('')
  const [addingList, setAddingList] = useState(false)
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
  const [search, setSearch] = useState('')
  const [showDueOnly, setShowDueOnly] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 760)
  const [createMenu, setCreateMenu] = useState(false)
  const [favorite, setFavorite] = useState(
    () => localStorage.getItem(`trello-favorite-${boardId}`) === '1',
  )
  const addListInput = useRef<HTMLInputElement>(null)
  const newCardInput = useRef<HTMLTextAreaElement>(null)
  const searchTerm = search.toLocaleLowerCase().trim()
  const visibleCards = cards.filter(
    (card) =>
      (!showDueOnly || Boolean(card.due_date)) &&
      (!searchTerm ||
        [
          card.title,
          card.content ?? '',
          ...card.labels.map((label) => label.text),
        ].some((value) => value.toLocaleLowerCase().includes(searchTerm))),
  )

  useEffect(() => {
    setFavorite(localStorage.getItem(`trello-favorite-${boardId}`) === '1')
  }, [boardId])

  useEffect(() => {
    if (addingTo !== null) newCardInput.current?.focus()
  }, [addingTo])

  useEffect(() => {
    if (addingList) addListInput.current?.focus()
  }, [addingList])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setSelectedCard(null)
      setBoardMenu(false)
      setCreateMenu(false)
      setColumnMenu(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setBoard(null)
    setSelectedCard(null)
    setAddingTo(null)
    setSearch('')
    if (!Number.isInteger(boardId) || boardId <= 0) {
      setError('Неверный адрес доски')
      setLoading(false)
      return
    }
    Promise.all([
      boardApi.get(boardId),
      boardApi.columns(boardId),
      boardApi.cards(boardId),
      boardApi.list(),
    ])
      .then(([loadedBoard, loadedColumns, loadedCards, loadedBoards]) => {
        if (!active) return
        setBoard(loadedBoard)
        setBoardTitle(loadedBoard.title)
        setColumns(loadedColumns)
        setCards(loadedCards)
        setAllBoards(loadedBoards)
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
      setAddingList(false)
    })
  }

  async function renameBoard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await run(async () => {
      const updated = await boardApi.update(boardId, boardTitle.trim())
      setBoard(updated)
      setAllBoards((current) =>
        current.map((item) => (item.id === boardId ? updated : item)),
      )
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

  async function duplicateCard() {
    if (!selectedCard) return
    const source = selectedCard
    await run(async () => {
      const copy = await boardApi.createCard(
        boardId,
        source.column_id,
        `${source.title} (копия)`,
        source.content,
      )
      try {
        if (source.labels.length || source.due_date) {
          await boardApi.updateCard(boardId, copy.id, {
            labels: source.labels,
            due_date: source.due_date,
          })
        }
      } catch (reason) {
        await boardApi.deleteCard(boardId, copy.id)
        throw reason
      }
      setCards(await boardApi.cards(boardId))
      setSelectedCard(null)
    })
  }

  function toggleFavorite() {
    const next = !favorite
    setFavorite(next)
    localStorage.setItem(`trello-favorite-${boardId}`, next ? '1' : '0')
  }

  function openQuickCreate() {
    setCreateMenu(false)
    if (columns.length) {
      setAddingTo(columns[0].id)
      setNewCardTitle('')
      setNewCardContent('')
    } else {
      setAddingList(true)
    }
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
      <GlobalHeader
        search={search}
        onSearchChange={setSearch}
        onCreate={() => setCreateMenu((value) => !value)}
        userName={user?.name}
        onLogout={signOut}
        searchPlaceholder="Поиск карточек"
      />
      {createMenu && (
        <div className="trello-create-menu">
          <button type="button" onClick={openQuickCreate}>
            <Icon name="plus" size={16} /> Новая карточка
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateMenu(false)
              setAddingList(true)
            }}
          >
            <Icon name="board" size={16} /> Новая колонка
          </button>
        </div>
      )}
      <div
        className={`trello-workspace${sidebarOpen ? '' : ' sidebar-collapsed'}`}
      >
        {sidebarOpen && (
          <aside className="trello-sidebar" aria-label="Навигация по доскам">
            <div className="trello-sidebar-head">
              <span className="trello-sidebar-monogram">
                {user?.name.slice(0, 1).toUpperCase()}
              </span>
              <div>
                <strong>Мои доски</strong>
                <small>Рабочее пространство</small>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Скрыть панель"
              >
                <Icon name="chevronLeft" size={17} />
              </button>
            </div>
            <Link to="/boards" className="trello-sidebar-item">
              <Icon name="grid" size={17} /> Все доски
            </Link>
            <p className="trello-sidebar-label">Ваши доски</p>
            {allBoards.map((item) => (
              <Link
                key={item.id}
                to={`/boards/${item.id}`}
                className={`trello-sidebar-item${item.id === boardId ? ' active' : ''}`}
              >
                <span className="trello-sidebar-board-mark" />
                <span>{item.title}</span>
              </Link>
            ))}
          </aside>
        )}
        <div className="trello-board-area">
          <div className="trello-board-toolbar">
            <div className="trello-toolbar-left">
              {!sidebarOpen && (
                <button
                  type="button"
                  className="trello-toolbar-icon"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Показать панель"
                >
                  <Icon name="panel" size={18} />
                </button>
              )}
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
              <button
                type="button"
                className={`trello-toolbar-icon${favorite ? ' favorite' : ''}`}
                onClick={toggleFavorite}
                aria-label={
                  favorite ? 'Убрать из избранного' : 'Добавить в избранное'
                }
                title={
                  favorite ? 'Убрать из избранного' : 'Добавить в избранное'
                }
              >
                <Icon name="star" size={19} />
              </button>
              <span className="trello-toolbar-divider" />
              <span className="trello-toolbar-item trello-private">
                <Icon name="lock" size={15} /> Личная доска
              </span>
            </div>
            <div className="trello-toolbar-right">
              <span className="trello-board-avatar" title={user?.name}>
                {user?.name.slice(0, 1).toUpperCase()}
              </span>
              <button
                type="button"
                className={`trello-filter-button${showDueOnly ? ' active' : ''}`}
                onClick={() => setShowDueOnly((value) => !value)}
                aria-pressed={showDueOnly}
              >
                <Icon name="filter" size={17} />{' '}
                <span>{showDueOnly ? 'Со сроком' : 'Фильтр'}</span>
              </button>
              <button
                type="button"
                className="trello-toolbar-icon"
                onClick={() => setBoardMenu(!boardMenu)}
                aria-label="Меню доски"
                aria-expanded={boardMenu}
              >
                <Icon name="more" size={20} />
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
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          window.location.href,
                        )
                        setBoardMenu(false)
                      } catch {
                        setError('Не удалось скопировать ссылку')
                      }
                    }}
                  >
                    <Icon name="copy" size={15} /> Копировать ссылку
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
                          onChange={(event) =>
                            setColumnTitle(event.target.value)
                          }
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
                    <span className="trello-list-count">
                      {
                        cards.filter((card) => card.column_id === column.id)
                          .length
                      }
                    </span>
                    <button
                      type="button"
                      className="trello-list-more"
                      aria-label={`Действия с колонкой ${column.title}`}
                      onClick={() =>
                        setColumnMenu(
                          columnMenu === column.id ? null : column.id,
                        )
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
                    {visibleCards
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
                          <span className="trello-card-title">
                            {card.title}
                          </span>
                          {card.content && (
                            <span className="trello-card-description">
                              {card.content}
                            </span>
                          )}
                          {(card.content || card.due_date) && (
                            <span
                              className="trello-card-meta"
                              aria-hidden="true"
                            >
                              {card.content && (
                                <Icon name="description" size={15} />
                              )}
                              {card.due_date && (
                                <span className="trello-due-badge">
                                  <Icon name="calendar" size={13} />{' '}
                                  {displayDate(card.due_date)}
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                      ))}
                    {addingTo === column.id ? (
                      <form
                        onSubmit={(event) => createCard(event, column.id)}
                        className="trello-card-form"
                      >
                        <textarea
                          ref={newCardInput}
                          value={newCardTitle}
                          onChange={(event) =>
                            setNewCardTitle(event.target.value)
                          }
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
                        <Icon name="plus" size={17} /> Добавить карточку
                      </button>
                    )}
                  </div>
                </section>
              ))}
              {addingList ? (
                <form
                  onSubmit={createColumn}
                  className="trello-add-list expanded"
                >
                  <input
                    ref={addListInput}
                    id="trello-new-list"
                    value={addTitle}
                    onChange={(event) => setAddTitle(event.target.value)}
                    placeholder="Название колонки"
                    maxLength={255}
                    required
                  />
                  <div>
                    <button type="submit" disabled={busy || !addTitle.trim()}>
                      Добавить колонку
                    </button>
                    <button
                      type="button"
                      className="trello-add-list-cancel"
                      onClick={() => {
                        setAddingList(false)
                        setAddTitle('')
                      }}
                      aria-label="Отмена"
                    >
                      <Icon name="close" size={19} />
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="trello-add-list-button"
                  onClick={() => setAddingList(true)}
                >
                  <Icon name="plus" size={18} /> Добавить ещё одну колонку
                </button>
              )}
            </div>
          ) : (
            <div className="trello-loading">
              <p>Доска недоступна.</p>
              <Link to="/boards">Вернуться к доскам</Link>
            </div>
          )}
        </div>
      </div>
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
              <Icon name="close" size={20} />
            </button>
            <div className="trello-modal-heading">
              <Icon name="board" size={22} />
              <div>
                <h2>{selectedCard.title}</h2>
                <p>
                  в колонке{' '}
                  <strong>
                    {
                      columns.find(
                        (column) => column.id === selectedCard.column_id,
                      )?.title
                    }
                  </strong>
                </p>
              </div>
            </div>
            <form onSubmit={saveCard}>
              <label>
                Название карточки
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
                <button type="button" onClick={duplicateCard} disabled={busy}>
                  <Icon name="copy" size={16} /> Копировать
                </button>
                <button
                  type="button"
                  className="trello-delete-card"
                  onClick={removeCard}
                  disabled={busy}
                >
                  <Icon name="trash" size={16} /> Удалить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
