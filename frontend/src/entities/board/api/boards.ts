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
}
