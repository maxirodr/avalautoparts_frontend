import { FormMessage } from '@/shared/ui/FormMessage'
import type { PiezaParaPedir } from '../api/pedidoApi'
import { enQueParte } from '../textos'

/** Lo que el servidor dice de la pieza elegida, antes de mandarla: adónde va y qué la puede frenar. */
export function AvisosDeLaPieza({ pieza }: { pieza: PiezaParaPedir }) {
  return (
    <div className="ordenes-avisos" role="group" aria-label="Sobre esta pieza">
      <p>
        <span className="ordenes-etiqueta">Equipo que la recibe (lo define el sistema)</span>{' '}
        <strong>{pieza.area_etiqueta}</strong>
      </p>
      {pieza.parte === null ? null : (
        <p>
          <span className="ordenes-etiqueta">Dónde está la pieza</span>{' '}
          <strong>
            {enQueParte(pieza.parte)}
            {pieza.donde_esta === null ? null : ` · ${pieza.donde_esta}`}
          </strong>
        </p>
      )}
      {pieza.condicion_entrega === null ? null : (
        <p>
          <span className="ordenes-etiqueta">Cómo se entrega</span>{' '}
          <strong>{pieza.condicion_entrega}</strong>
        </p>
      )}
      <FormMessage message={pieza.motivo_no_pedible} />
      <FormMessage
        tone="info"
        message={
          pieza.ya_pedida && pieza.motivo_no_pedible === null
            ? 'Esta pieza ya tiene una orden de desarme abierta.'
            : undefined
        }
      />
      <FormMessage
        tone="info"
        message={
          pieza.necesita_autorizacion
            ? 'El trámite de esta pieza no está finalizado: el pedido queda esperando la autorización del supervisor antes de salir al predio.'
            : undefined
        }
      />
      <FormMessage
        tone="info"
        message={
          pieza.se_desarma_ahi
            ? undefined
            : 'El vehículo está donde no se hace ese desarme: la orden queda esperando el auto hasta que lo lleven.'
        }
      />
      <FormMessage
        tone="info"
        message={
          pieza.a_confirmar
            ? 'Esta pieza está a confirmar: figura sugerida en el stock. Podés pedirla igual o consultarle antes al buscador.'
            : undefined
        }
      />
    </div>
  )
}
