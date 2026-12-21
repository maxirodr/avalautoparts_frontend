import { Button } from '@/shared/ui/Button'

interface SucursalDelEquipoProps {
  nombre: string
  onCambiar: () => void
}

/** En el celular del predio la sucursal queda recordada: se ve arriba y se cambia con un toque. */
export function SucursalDelEquipo({ nombre, onCambiar }: SucursalDelEquipoProps) {
  return (
    <div className="auth__sucursal">
      <strong>{nombre}</strong>
      <Button onClick={onCambiar}>Cambiar la sucursal</Button>
    </div>
  )
}
