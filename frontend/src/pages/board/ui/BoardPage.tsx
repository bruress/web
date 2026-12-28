import { Link, useParams } from 'react-router'

export function BoardPage() {
  const { boardId } = useParams()
  return (
    <main className="workspace-screen">
      <header className="workspace-header">
        <Link to="/boards" className="workspace-logo">
          ← Доски
        </Link>
      </header>
      <section className="workspace-content">
        <h1>Доска {boardId}</h1>
        <p>
          Экран доски будет подключён к API и оформлен по визуальному эталону.
        </p>
      </section>
    </main>
  )
}
