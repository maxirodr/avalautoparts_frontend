import { urlDeArchivo } from '@/shared/api/urlDeArchivo'
import { Chip } from '@/shared/ui/Chip'
import type { Orden } from '../api/ordenesApi'
import { ESTADO_DE_LA_ORDEN } from '../textos'

/** En qué está la orden y, si no avanzó, por qué: el rechazo con su motivo y qué pasó con el stock. */
export function EstadoDeLaOrden({ orden }: { orden: Orden }) {
  const estado = ESTADO_DE_LA_ORDEN[orden.estado]
  const { rechazo } = orden
  return (
    <span className="tablero__estado">
      <span className="chips">
        <Chip tone={estado.tono}>{estado.texto}</Chip>
        {orden.cliente_esperando ? <Chip tone="danger">Cliente esperando</Chip> : null}
        {orden.demorada ? <Chip tone="warning">Demorada</Chip> : null}
      </span>
      {orden.llego_a_sucursal_at !== null ? (
        <span>Llegó a {orden.sucursal_retiro ?? 'la sucursal'}</span>
      ) : orden.estado === 'lista' && orden.sucursal_retiro !== null ? (
        <span>Va a {orden.sucursal_retiro}, donde la retira</span>
      ) : null}
      {rechazo === null ? null : (
        <>
          <span>
            {rechazo.motivo_etiqueta}
            {rechazo.comentario === null ? null : `: «${rechazo.comentario}»`}
          </span>
          {rechazo.ajuste_etiqueta === null ? null : <span>{rechazo.ajuste_etiqueta}</span>}
          {rechazo.foto === null ? null : (
            <a href={urlDeArchivo(rechazo.foto.url)} target="_blank" rel="noreferrer">
              Ver la foto
            </a>
          )}
        </>
      )}
    </span>
  )
}
