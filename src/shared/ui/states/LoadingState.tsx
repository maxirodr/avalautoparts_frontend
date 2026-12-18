import { ScreenState } from './ScreenState'

export function LoadingState({ label = 'Cargando…' }: { label?: string }) {
  return <ScreenState role="status" title={label} />
}
