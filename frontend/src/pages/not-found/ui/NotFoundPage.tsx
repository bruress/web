import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="screen-message">
      <div>
        <h1>Страница не найдена</h1>
        <p>Проверьте адрес или вернитесь к своим доскам.</p>
        <Link to="/boards">К доскам →</Link>
      </div>
    </main>
  )
}
