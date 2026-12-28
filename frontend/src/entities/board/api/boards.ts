import { request } from '../../../shared/api'

export interface Board {
  id: number
  title: string
}

export interface BoardColumn {
  id: number
  board_id: number
  title: string
  position: number
}

export interface Card {
  id: number
  board_id: number
  column_id: number
  title: string
  content: string | null
  labels: CardLabel[]
  due_date: string | null
  position: number
}

export type LabelColor =
  'green' | 'yellow' | 'orange' | 'red' | 'purple' | 'blue' | 'cyan' | 'pink'

export interface CardLabel {
  text: string
  color: LabelColor
}

export const boardApi = {
  async list(): Promise<Board[]> {
    return (await request<{ boards: Board[] }>('/api/boards')).boards
  },
  async create(title: string): Promise<Board> {
    return (
      await request<{ board: Board }>('/api/boards', {
        method: 'POST',
        body: { title },
      })
    ).board
  },
  async get(boardId: number): Promise<Board> {
    return (await request<{ board: Board }>(`/api/boards/${boardId}`)).board
  },
  async update(boardId: number, title: string): Promise<Board> {
    return (
      await request<{ board: Board }>(`/api/boards/${boardId}`, {
        method: 'PATCH',
        body: { title },
      })
    ).board
  },
  async delete(boardId: number): Promise<void> {
    await request(`/api/boards/${boardId}`, { method: 'DELETE' })
  },
  async columns(boardId: number): Promise<BoardColumn[]> {
    return (
      await request<{ columns: BoardColumn[] }>(
        `/api/boards/${boardId}/columns`,
      )
    ).columns
  },
  async createColumn(boardId: number, title: string): Promise<BoardColumn> {
    return (
      await request<{ column: BoardColumn }>(`/api/boards/${boardId}/columns`, {
        method: 'POST',
        body: { title },
      })
    ).column
  },
  async updateColumn(
    boardId: number,
    columnId: number,
    title: string,
  ): Promise<BoardColumn> {
    return (
      await request<{ column: BoardColumn }>(
        `/api/boards/${boardId}/columns/${columnId}`,
        { method: 'PATCH', body: { title } },
      )
    ).column
  },
  async deleteColumn(boardId: number, columnId: number): Promise<void> {
    await request(`/api/boards/${boardId}/columns/${columnId}`, {
      method: 'DELETE',
    })
  },
  async moveColumn(
    boardId: number,
    columnId: number,
    direction: 'left' | 'right',
  ): Promise<BoardColumn[]> {
    return (
      await request<{ columns: BoardColumn[] }>(
        `/api/boards/${boardId}/columns/${columnId}/move`,
        { method: 'POST', body: { direction } },
      )
    ).columns
  },
  async cards(boardId: number): Promise<Card[]> {
    return (await request<{ cards: Card[] }>(`/api/boards/${boardId}/cards`))
      .cards
  },
  async createCard(
    boardId: number,
    columnId: number,
    title: string,
    content: string | null,
  ): Promise<Card> {
    return (
      await request<{ card: Card }>(`/api/boards/${boardId}/cards`, {
        method: 'POST',
        body: { column_id: columnId, title, content },
      })
    ).card
  },
  async updateCard(
    boardId: number,
    cardId: number,
    changes: {
      title?: string
      content?: string | null
      column_id?: number
      labels?: CardLabel[]
      due_date?: string | null
    },
  ): Promise<Card> {
    return (
      await request<{ card: Card }>(`/api/boards/${boardId}/cards/${cardId}`, {
        method: 'PATCH',
        body: changes,
      })
    ).card
  },
  async deleteCard(boardId: number, cardId: number): Promise<void> {
    await request(`/api/boards/${boardId}/cards/${cardId}`, {
      method: 'DELETE',
    })
  },
}
