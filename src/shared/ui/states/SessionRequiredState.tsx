import { ScreenState } from './ScreenState'

export function SessionRequiredState() {
  return (
    <ScreenState
      title="Tu sesión no está activa"
      description="Volvé a ingresar para seguir. Lo que estabas cargando quedó guardado."
    />
  )
}
