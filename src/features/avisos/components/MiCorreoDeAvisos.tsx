import { FormMessage } from '@/shared/ui/FormMessage'
import { useGuardarMiCorreo, useMiCorreo } from '../hooks/useCorreo'

/** En Mi cuenta: cada persona elige si además le llegan por correo (§4). */
export function MiCorreoDeAvisos() {
  const preferencia = useMiCorreo()
  const guardar = useGuardarMiCorreo()
  const recibe = guardar.isPending ? guardar.variables : preferencia.data?.recibir_email

  return (
    <div>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={recibe ?? false}
          disabled={recibe === undefined || guardar.isPending}
          onChange={(event) => {
            guardar.mutate(event.target.checked)
          }}
        />
        Recibir mis avisos también por correo
      </label>
      <FormMessage message={guardar.error?.message ?? preferencia.error?.message} />
      <FormMessage tone="success" message={guardar.data?.message} />
    </div>
  )
}
