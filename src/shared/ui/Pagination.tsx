import { Button } from './Button'
import './pagination.css'

interface PaginationProps {
  page: number
  lastPage: number
  onChange: (page: number) => void
}

/** Anterior / siguiente. Con una sola página no ocupa lugar. */
export function Pagination({ page, lastPage, onChange }: PaginationProps) {
  if (lastPage <= 1) return null
  return (
    <nav className="pagination" aria-label="Páginas">
      <Button
        disabled={page <= 1}
        onClick={() => {
          onChange(page - 1)
        }}
      >
        Anterior
      </Button>
      <span>
        Página {page} de {lastPage}
      </span>
      <Button
        disabled={page >= lastPage}
        onClick={() => {
          onChange(page + 1)
        }}
      >
        Siguiente
      </Button>
    </nav>
  )
}
