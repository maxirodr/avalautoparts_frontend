import { Button } from '@/shared/ui/Button'

interface NoSePudoCargarProps {
  /** Qué parte de la pantalla faltó. */
  que: string
  error: Error | null
  onReintentar: () => void
}

/** Una lectura secundaria falló: se dice cuál y por qué, y lo demás de la pantalla sigue en pie. */
export function NoSePudoCargar({ que, error, onReintentar }: NoSePudoCargarProps) {
  if (error === null) return null
  return (
    <div className="logistica-falta" role="alert">
      <p>
        <strong>No se pudo cargar {que}.</strong> {error.message} Lo demás de la pantalla sigue
        disponible.
      </p>
      <Button onClick={onReintentar}>Reintentar</Button>
    </div>
  )
}
