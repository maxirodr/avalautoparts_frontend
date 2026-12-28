import { FormMessage } from '@/shared/ui/FormMessage'
import { registrar, type Expediente } from '../api/casos08Api'
import { useRegistrar } from '../useCasos08'

/** Si este vehículo lleva denuncia de venta. Hacerla siempre o no es política de la empresa. */
export function LlevaDenuncia({ expediente }: { expediente: Expediente }) {
  const { uuid } = expediente.caso
  const cambiar = useRegistrar(uuid, (requerida: boolean) =>
    registrar(uuid, { parte: 'denuncia-requerida', method: 'PUT', valores: { requerida } }),
  )
  return (
    <>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={expediente.denuncia_requerida === true}
          disabled={cambiar.isPending}
          onChange={(event) => {
            cambiar.mutate(event.target.checked)
          }}
        />
        Lleva denuncia de venta
      </label>
      <FormMessage message={cambiar.error?.message} />
    </>
  )
}
