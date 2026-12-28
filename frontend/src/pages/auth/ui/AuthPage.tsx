import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../../entities/session'
import { ApiError, type FieldErrors } from '../../../shared/api'
import { Icon } from '../../../shared/ui/Icon'
import { TrelloLogo } from '../../../shared/ui/TrelloLogo'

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
  const [showPassword, setShowPassword] = useState(false)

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
        <TrelloLogo link={false} />
        <h1 className="auth-heading">
          {isRegister ? 'Создать аккаунт Trello' : 'Войти в Trello'}
        </h1>
        <p className="auth-description">
          {isRegister
            ? 'Все ваши доски и задачи в одном месте.'
            : 'Продолжите работу со своими досками.'}
        </p>
        <form onSubmit={submit} className="auth-form">
          {isRegister && (
            <label className="auth-field">
              <span>
                Имя <b>*</b>
              </span>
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
            <span>
              Электронная почта <b>*</b>
            </span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Введите адрес почты"
              required
              maxLength={255}
            />
            {fieldErrors.email && (
              <small role="alert">{fieldErrors.email}</small>
            )}
          </label>
          <label className="auth-field">
            <span>
              Пароль <b>*</b>
            </span>
            <span className="auth-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={
                  isRegister ? 'Не меньше 8 символов' : 'Введите пароль'
                }
                required
                minLength={isRegister ? 8 : undefined}
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              >
                <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </span>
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
        <div className="auth-footer">
          <span>Trello</span>
          <p>Организуйте работу так, как удобно вам.</p>
        </div>
      </div>
    </main>
  )
}
