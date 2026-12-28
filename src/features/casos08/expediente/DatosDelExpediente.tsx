import { Datos } from '@/features/casos/componentes/Datos'
import { pesos } from '@/shared/format/dinero'
import { fecha } from '@/shared/format/fecha'
import { Button } from '@/shared/ui/Button'
import type { Expediente } from '../api/casos08Api'
import { facturaDelExpediente } from '../componentes/facturaDelExpediente'
import { Parte } from '../componentes/Parte'
import { useProvincias } from './useProvincias'

interface DatosDelExpedienteProps {
  expediente: Expediente
  onCambiar: (() => void) | null
}

/** Con qué entró el vehículo y por dónde va. */
export function DatosDelExpediente({ expediente, onCambiar }: DatosDelExpedienteProps) {
  const provincias = useProvincias()
  const provincia = (id: number | null) =>
    provincias.find(({ value }) => value === String(id))?.label
  const { registro_actual, provincia_actual_id, provincia_id, camino, espera_vence_el } = expediente
  const { cerrado_at, vuelve_a_la_baja, a_autofacturar } = expediente
  const importe = (centavos: number | null) => (centavos === null ? null : pesos(centavos))

  return (
    <Parte
      titulo="El vehículo y su camino"
      acciones={onCambiar === null ? null : <Button onClick={onCambiar}>Cargar los datos</Button>}
    >
      {cerrado_at === null ? null : (
        <p>
          <strong>Cerrado el {fecha(cerrado_at)}.</strong> Tiene todos sus comprobantes.
        </p>
      )}
      {vuelve_a_la_baja === null ? null : (
        <p>
          <strong>Volvió al circuito de baja el {fecha(vuelve_a_la_baja.cuando)}.</strong>{' '}
          {vuelve_a_la_baja.quien === null ? null : `Lo decidió ${vuelve_a_la_baja.quien}. `}
          {vuelve_a_la_baja.motivo}
        </p>
      )}
      {a_autofacturar && camino?.valor === 'largo' ? (
        <p>
          <strong>Se cumplió la espera:</strong> hay que transferirlo a nombre de Aval y
          autofacturar.
        </p>
      ) : null}
      <Datos
        items={[
          ['¿Lleva factura?', facturaDelExpediente(expediente)],
          ['Camino', camino?.etiqueta],
          ...(camino?.valor === 'espera'
            ? [
                [
                  'Espera hasta',
                  espera_vence_el === null
                    ? 'Sin definir: no hay plazo cargado'
                    : fecha(espera_vence_el),
                ] as const,
              ]
            : []),
          [
            'Radicado al entrar',
            [expediente.registro, provincia(provincia_id)].filter(Boolean).join(' · '),
          ],
          [
            'Radicado hoy',
            [registro_actual, provincia(provincia_actual_id)].filter(Boolean).join(' · '),
          ],
          ['Quién cobra la patente', expediente.ente?.etiqueta],
          ['Tipo de gestión', expediente.tipo_gestion],
          ['Deuda de patentes al entrar', importe(expediente.deuda_patentes)],
          ['Deuda de multas al entrar', importe(expediente.deuda_multas)],
        ]}
      />
    </Parte>
  )
}
