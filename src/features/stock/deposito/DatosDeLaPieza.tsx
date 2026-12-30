import type { PiezaDeDeposito } from './depositoApi'

/** Nombre, RP y vehículo, y con qué se la identifica: lo que se lee de un vistazo en el depósito. */
export function DatosDeLaPieza({ pieza }: { pieza: PiezaDeDeposito }) {
  return (
    <span className="pieza-de-deposito">
      <strong>{pieza.nombre}</strong>
      <span>
        {pieza.rp === null ? null : <strong className="pieza-de-deposito__rp">RP {pieza.rp}</strong>}
        {pieza.vehiculo === null ? null : ` ${pieza.vehiculo}`}
      </span>
      <span className="pieza-de-deposito__identificacion">
        {pieza.con_documentacion ? pieza.identificacion : `${pieza.identificacion} · sin documentación`}
      </span>
      {pieza.donde === null ? null : <span>{pieza.donde}</span>}
      {pieza.solo_venta_directa ? (
        <span className="pieza-de-deposito__aviso">
          Solo para venta directa: sin oblea no va a estantería
        </span>
      ) : null}
    </span>
  )
}
