import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError, request, setCsrfToken } from '../../../shared/api'

export interface User {
  id: number
  name: string
  email: string
}

interface AuthResponse {
  user: User
  csrf_token: string
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    request<AuthResponse>('/api/users/me')
      .then((response) => {
        if (!active) return
        setCsrfToken(response.csrf_token)
        setUser(response.user)
      })
      .catch((error: unknown) => {
        if (!active) return
        setCsrfToken(null)
        if (!(error instanceof ApiError && error.status === 401)) {
          console.error('Не удалось восстановить сессию', error)
        }
        setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setCsrfToken(response.csrf_token)
    setUser(response.user)
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const response = await request<AuthResponse>('/api/auth/register', {
        method: 'POST',
        body: { name, email, password },
      })
      setCsrfToken(response.csrf_token)
      setUser(response.user)
    },
    [],
  )

  const logout = useCallback(async () => {
    await request<{ message: string }>('/api/auth/logout', { method: 'POST' })
    setCsrfToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is missing')
  return value
}
