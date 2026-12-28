import { fecha } from '@/shared/format/fecha'
import { Chip } from '@/shared/ui/Chip'
import type { FichaDelCaso } from '../api/fichaApi'

const FACTURA = 'factura_proveedor'

interface Paso {
  nombre: string
  detalle: string
  listo: boolean
}

/** Cada paso sale de lo que ya está registrado en el caso: acá no se decide nada. */
function pasosDe({ documentos_faltantes: faltan, documentos, movimientos }: FichaDelCaso): Paso[] {
  const papeles = faltan.filter(({ codigo }) => codigo !== FACTURA)
  const sinFactura = papeles.length !== faltan.length
  const porMovimiento = (nombre: string, tipo: string, pendiente: string): Paso => {
    const movimiento = movimientos.find((uno) => uno.tipo.valor === tipo)
    return movimiento === undefined
      ? { nombre, detalle: pendiente, listo: false }
      : { nombre, detalle: `${movimiento.tipo.etiqueta} · ${fecha(movimiento.fecha)}`, listo: true }
  }
  return [
    {
      nombre: 'Documentación del caso',
      detalle:
        papeles.length === 0
          ? `Documentos cargados: ${documentos.length}`
          : `Falta: ${papeles.map(({ nombre }) => nombre).join(', ')}`,
      listo: papeles.length === 0,
    },
    porMovimiento('Retiro y traslado', 'llegada', 'Todavía no llegó al predio'),
    porMovimiento('Trámite presentado ante el ente', 'envio_ente', 'Sin presentar'),
    porMovimiento('Trámite finalizado', 'aprobacion_ente', 'Sin finalizar'),
    {
      nombre: 'Factura del proveedor',
      detalle: sinFactura ? 'Sin cargar' : 'Cargada',
      listo: !sinFactura,
    },
  ]
}

export function PasoAPaso({ caso }: { caso: FichaDelCaso }) {
  return (
    <section aria-labelledby="paso-a-paso">
      <h2 id="paso-a-paso" className="casos-subtitulo">
        El trámite, paso a paso
      </h2>
      <ol className="casos-pasos">
        {pasosDe(caso).map(({ nombre, detalle, listo }) => (
          <li key={nombre}>
            <span className="casos-pasos__nombre">{nombre}</span>
            <span className="casos-pasos__detalle">{detalle}</span>
            <Chip tone={listo ? 'info' : 'danger'}>{listo ? 'Listo' : 'Falta'}</Chip>
          </li>
        ))}
      </ol>
    </section>
  )
}
