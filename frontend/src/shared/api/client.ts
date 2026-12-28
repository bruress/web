export type FieldErrors = Record<string, string>

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: FieldErrors = {},
  ) {
    super(message)
  }
}

let csrfToken: string | null = null

export function setCsrfToken(token: string | null): void {
  csrfToken = token
}

export async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = options.method ?? 'GET'
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined)
    headers.set('Content-Type', 'application/json')
  if (csrfToken && method !== 'GET') headers.set('X-CSRF-Token', csrfToken)

  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError('Не удалось связаться с сервером', 0)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new ApiError('Сервер вернул некорректный ответ', response.status)
  }
  if (!response.ok) {
    const data = payload as { message?: string; errors?: FieldErrors }
    throw new ApiError(
      data?.message ?? 'Ошибка запроса',
      response.status,
      data?.errors ?? {},
    )
  }
  return payload as T
}
