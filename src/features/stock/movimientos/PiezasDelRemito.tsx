import { cuando } from '@/shared/format/cuando'
import { Chip } from '@/shared/ui/Chip'
import { DatosDeLaPieza } from '../deposito/DatosDeLaPieza'
import { comoPieza, cuentaDePiezas, ESTADO_DE_REMITO, estadoDeLaLinea } from './remito'
import type { Remito } from './remitosApi'

/** La cabecera del remito: de dónde a dónde, cuántas piezas y quién lo despachó y lo recibió. */
export function ResumenDelRemito({ remito }: { remito: Remito }) {
  const estado = ESTADO_DE_REMITO[remito.estado]
  const datos: readonly [string, string | null][] = [
    ['Sale de', remito.origen],
    ['Va a', remito.destino],
    ['Piezas', cuentaDePiezas(remito)],
    [remito.despachado_at === null ? 'Armado' : 'Despachado', cuando(remito.fecha)],
    ['Despacha', remito.despacha],
    ['Recibido', remito.recibido_at === null ? null : cuando(remito.recibido_at)],
    ['Recibe', remito.recibe],
  ]
  return (
    <section className="remito__resumen" aria-label="Datos del remito">
      <Chip tone={estado.tono}>{estado.texto}</Chip>
      <dl className="remito__datos">
        {datos.map(([nombre, valor]) =>
          valor === null ? null : (
            <div key={nombre}>
              <dt>{nombre}</dt>
              <dd>{valor}</dd>
            </div>
          ),
        )}
      </dl>
    </section>
  )
}

/** Cada pieza con su RP, su oblea si la tiene, su estado y de dónde salió; y si llegó, cuando ya se recibió. */
export function PiezasDelRemito({ remito }: { remito: Remito }) {
  return (
    <ul className="piezas-de-deposito" aria-label="Piezas del remito">
      {remito.lineas.map((linea) => {
        const estado = estadoDeLaLinea(linea)
        return (
          <li key={linea.pieza_uuid} aria-label={linea.nombre}>
            <div className="piezas-de-deposito__fila remito__linea">
              <DatosDeLaPieza pieza={comoPieza(linea)} />
              <span className="remito__resultado">
                {estado === null ? null : <span>{`Estado: ${estado}`}</span>}
                {linea.recibida === true ? <Chip tone="success">Llegó</Chip> : null}
                {linea.recibida === false ? <Chip tone="danger">No llegó</Chip> : null}
                {linea.diferencia_motivo === null ? null : <span>{linea.diferencia_motivo}</span>}
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
