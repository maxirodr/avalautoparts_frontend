import type { ReactNode } from 'react'
import './chip.css'

interface ChipProps {
  tone?: 'info' | 'success' | 'warning' | 'danger' | 'muted'
  children: ReactNode
}

/** Etiqueta corta de estado. El color acompaña al texto, nunca lo reemplaza. */
export function Chip({ tone = 'info', children }: ChipProps) {
  return <span className={tone === 'info' ? 'chip' : `chip chip--${tone}`}>{children}</span>
}
