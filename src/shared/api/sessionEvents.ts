/** Recibe por qué se cerró, si el servidor lo explicó. */
type Listener = (reason: string | null) => void

const listeners = new Set<Listener>()

/** Se suscribe al aviso de "sesión vencida" (401). Devuelve la función para desuscribirse. */
export function onSessionExpired(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function notifySessionExpired(reason: string | null): void {
  listeners.forEach((listener) => {
    listener(reason)
  })
}
