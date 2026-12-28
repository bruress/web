import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../../entities/session'
import { ApiError, type FieldErrors } from '../../../shared/api'

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const { login, register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    setFieldErrors({})
    try {
      if (isRegister) await register(name, email, password)
      else await login(email, password)
      const state = location.state as { from?: string } | null
      navigate(state?.from ?? '/boards', { replace: true })
    } catch (reason) {
      if (reason instanceof ApiError) {
        setError(reason.message)
        setFieldErrors(reason.errors)
      } else {
        setError('Не удалось выполнить запрос')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand" aria-label="Kanban">
          <span className="auth-brand-mark" aria-hidden="true">
            <i />
            <i />
          </span>
          <span>Kanban</span>
        </div>
        <h1 className="auth-heading">
          {isRegister ? 'Создать аккаунт' : 'Войти в аккаунт'}
        </h1>
        <p className="auth-description">
          {isRegister
            ? 'Создайте доску и организуйте работу команды.'
            : 'Вернитесь к своим доскам и задачам.'}
        </p>
        <form onSubmit={submit} className="auth-form">
          {isRegister && (
            <label className="auth-field">
              <span>Имя</span>
              <input
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Как к вам обращаться"
                required
                maxLength={255}
              />
              {fieldErrors.name && (
                <small role="alert">{fieldErrors.name}</small>
              )}
            </label>
          )}
          <label className="auth-field">
            <span>Электронная почта</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              required
              maxLength={255}
            />
            {fieldErrors.email && (
              <small role="alert">{fieldErrors.email}</small>
            )}
          </label>
          <label className="auth-field">
            <span>Пароль</span>
            <input
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Не меньше 8 символов"
              required
              minLength={isRegister ? 8 : undefined}
            />
            {fieldErrors.password && (
              <small role="alert">{fieldErrors.password}</small>
            )}
          </label>
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}
          <button className="auth-submit" type="submit" disabled={pending}>
            {pending
              ? 'Подождите…'
              : isRegister
                ? 'Зарегистрироваться'
                : 'Войти'}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Войти' : 'Зарегистрироваться'}
          </Link>
        </p>
      </div>
    </main>
  )
}
