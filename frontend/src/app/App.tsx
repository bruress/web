import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { AuthProvider, useAuth } from '../entities/session'
import { AuthPage } from '../pages/auth'
import { BoardPage } from '../pages/board'
import { BoardsPage } from '../pages/boards'
import { NotFoundPage } from '../pages/not-found'

function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="screen-message">Проверяем сессию…</div>
  if (!user)
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  return <Outlet />
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="screen-message">Проверяем сессию…</div>
  return user ? <Navigate to="/boards" replace /> : children
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/boards" replace />} />
        <Route
          path="/login"
          element={
            <PublicOnly>
              <AuthPage mode="login" />
            </PublicOnly>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnly>
              <AuthPage mode="register" />
            </PublicOnly>
          }
        />
        <Route element={<RequireAuth />}>
          <Route path="/boards" element={<BoardsPage />} />
          <Route path="/boards/:boardId" element={<BoardPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  )
}
