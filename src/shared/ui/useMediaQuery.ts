import { useCallback, useSyncExternalStore } from 'react'

/** El mismo corte que usan los estilos: por debajo, es un celular. */
export const CELULAR = '(max-width: 47.99rem)'

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => {
        list.removeEventListener('change', onChange)
      }
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}
