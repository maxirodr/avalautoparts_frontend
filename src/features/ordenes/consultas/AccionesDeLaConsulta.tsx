import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { cerrarConsulta, confirmarPiezaDeLaConsulta, type Consulta } from '../api/consultasApi'
import { rutaDePedido } from '../rutasDeOrdenes'

interface AccionesProps {
  consulta: Consulta
  onCambio: (consulta: Consulta, mensaje: string | null) => void
}

/**
 * Lo que cada uno hace con la consulta a la vista: el vendedor que la hizo pide el desarme o la da por cerrada;
 * quien va a ver la pieza la confirma en el stock si todavía figuraba sugerida.
 */
export function AccionesDeLaConsulta({ consulta, onCambio }: AccionesProps) {
  const perfil = usePerfil()
  const pide = useCan('ordenes.crear')
  const consultaPermitida = useCan('ordenes.consultar')
  const confirma = useCan('stock.confirmar_pieza')
  const [preguntaCerrar, setPreguntaCerrar] = useState(false)
  const esMia = perfil !== null && perfil.uuid === consulta.vendedor?.uuid
  const abierta = consulta.estado !== 'cerrada'
  const alTerminar = ({ data, message }: { data: Consulta; message: string | null }) => {
    setPreguntaCerrar(false)
    onCambio(data, message)
  }
  const cerrar = useMutation({
    mutationFn: () => cerrarConsulta(consulta.uuid),
    onSuccess: alTerminar,
  })
  const confirmar = useMutation({
    mutationFn: () => confirmarPiezaDeLaConsulta(consulta.uuid),
    onSuccess: alTerminar,
  })

  return (
    <div className="consulta__acciones">
      {confirma && abierta && consulta.pieza.a_confirmar === true ? (
        <div className="ordenes-aviso">
          <p>La pieza figura sugerida en el stock. Si la viste en el vehículo, confirmala.</p>
          <Button
            className="button--large"
            disabled={confirmar.isPending}
            onClick={() => {
              confirmar.mutate()
            }}
          >
            {confirmar.isPending ? 'Confirmando…' : 'Confirmar que la pieza está'}
          </Button>
          <FormMessage message={confirmar.error?.message} />
        </div>
      ) : null}
      {esMia && abierta && pide && consulta.vehiculo !== null ? (
        <Link
          className="button-link button-link--primary"
          to={rutaDePedido({
            caso: consulta.vehiculo.caso_uuid,
            pieza: consulta.pieza.uuid,
            consulta: consulta.uuid,
          })}
        >
          Pedir la orden de desarme
        </Link>
      ) : null}
      {esMia && abierta && consultaPermitida ? (
        <Button
          onClick={() => {
            setPreguntaCerrar(true)
          }}
        >
          Dar por cerrada
        </Button>
      ) : null}
      {preguntaCerrar ? (
        <ConfirmDialog
          title="Dar la consulta por cerrada"
          description="Cerrada, la consulta ya no recibe mensajes. Queda registrada con todo el hilo."
          confirmLabel="Dar por cerrada"
          pending={cerrar.isPending}
          error={cerrar.error?.message}
          onConfirm={() => {
            cerrar.mutate()
          }}
          onClose={() => {
            setPreguntaCerrar(false)
          }}
        />
      ) : null}
    </div>
  )
}
