import { Link } from 'react-router'

export function TrelloLogo({ link = true }: { link?: boolean }) {
  const content = (
    <>
      <span className="trello-logo-mark" aria-hidden="true">
        <i />
        <i />
      </span>
      <span>Trello</span>
    </>
  )
  return link ? (
    <Link to="/boards" className="trello-logo" aria-label="Trello — все доски">
      {content}
    </Link>
  ) : (
    <div className="trello-logo" aria-label="Trello">
      {content}
    </div>
  )
}
