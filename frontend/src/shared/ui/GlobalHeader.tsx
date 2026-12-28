import { Link } from 'react-router'
import { Icon } from './Icon'
import { TrelloLogo } from './TrelloLogo'

export function GlobalHeader({
  search,
  onSearchChange,
  onCreate,
  userName,
  onLogout,
  searchPlaceholder = 'Поиск по доскам',
}: {
  search: string
  onSearchChange: (value: string) => void
  onCreate: () => void
  userName?: string
  onLogout: () => void
  searchPlaceholder?: string
}) {
  return (
    <header className="app-header">
      <div className="app-header-brand">
        <Link to="/boards" className="app-header-grid" aria-label="Все доски">
          <Icon name="grid" size={17} />
        </Link>
        <TrelloLogo />
        <Link to="/boards" className="app-header-boards">
          Доски
        </Link>
      </div>
      <div className="app-header-search">
        <Icon name="search" size={17} />
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Очистить поиск"
          >
            <Icon name="close" size={15} />
          </button>
        )}
      </div>
      <div className="app-header-actions">
        <button type="button" className="app-header-create" onClick={onCreate}>
          <Icon name="plus" size={16} />
          <span>Создать</span>
        </button>
        <span className="app-header-user" title={userName}>
          {userName?.slice(0, 1).toUpperCase() || 'U'}
        </span>
        <button
          type="button"
          className="app-header-logout"
          onClick={onLogout}
          aria-label="Выйти"
          title="Выйти"
        >
          <Icon name="logout" size={17} />
        </button>
      </div>
    </header>
  )
}
