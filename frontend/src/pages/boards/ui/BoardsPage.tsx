import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../../entities/session'

export function BoardsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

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
        <h1>Ваши доски</h1>
        <p>
          Ваше рабочее пространство готово. Подключение досок — следующий этап
          проекта.
        </p>
        {error && (
          <p role="alert" className="workspace-error">
            {error}
          </p>
        )}
      </section>
    </main>
  )
}
