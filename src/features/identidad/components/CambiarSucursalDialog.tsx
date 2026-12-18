import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import type { Perfil } from '../api/perfilSchema'
import { useCambiarSucursal } from '../session/useCambiarSucursal'

interface CambiarSucursalDialogProps {
  perfil: Perfil
  onClose: () => void
}

/** Cambiar de sucursal sin volver a entrar (C.0). */
export function CambiarSucursalDialog({ perfil, onClose }: CambiarSucursalDialogProps) {
  const [elegida, setElegida] = useState(perfil.sucursal?.uuid ?? '')
  const cambiar = useCambiarSucursal()

  return (
    <Dialog title="Cambiar de sucursal" onClose={onClose}>
      <form
        className="dialog__form"
        onSubmit={(event) => {
          event.preventDefault()
          cambiar.mutate(elegida, { onSuccess: onClose })
        }}
      >
        <SelectField
          label="Sucursal donde estoy trabajando"
          value={elegida}
          onChange={(event) => {
            setElegida(event.target.value)
          }}
          options={perfil.sucursales.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
        />
        <FormMessage message={cambiar.error?.message} />
        <div className="dialog__actions">
          <Button
            type="submit"
            className="button--primary"
            disabled={cambiar.isPending || elegida === '' || elegida === perfil.sucursal?.uuid}
          >
            {cambiar.isPending ? 'Cambiando…' : 'Cambiar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
