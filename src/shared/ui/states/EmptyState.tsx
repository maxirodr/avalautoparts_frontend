import type { ReactNode } from 'react'
import { ScreenState } from './ScreenState'

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState(props: EmptyStateProps) {
  return <ScreenState {...props} />
}
