import type { PiezaDeDeposito } from './depositoApi'

/** Lo que alcanza para reconocer una pieza en una lista: sirve para el depósito y para un remito. */
export type PiezaALaVista = Pick<
  PiezaDeDeposito,
  | 'uuid'
  | 'nombre'
  | 'rp'
  | 'vehiculo'
  | 'con_documentacion'
  | 'identificacion'
  | 'donde'
  | 'solo_venta_directa'
>

/** Nombre, RP y vehículo, con qué se la identifica y dónde está: lo que se lee de un vistazo. */
export function DatosDeLaPieza({ pieza }: { pieza: PiezaALaVista }) {
  return (
    <span className="pieza-de-deposito">
      <strong>{pieza.nombre}</strong>
      <span>
        {pieza.rp === null ? null : (
          <strong className="pieza-de-deposito__rp">RP {pieza.rp}</strong>
        )}
        {pieza.vehiculo === null ? null : ` ${pieza.vehiculo}`}
      </span>
      <span className="pieza-de-deposito__identificacion">
        {pieza.con_documentacion
          ? pieza.identificacion
          : `${pieza.identificacion} · sin documentación`}
      </span>
      <span>{pieza.donde}</span>
      {pieza.solo_venta_directa ? (
        <span className="pieza-de-deposito__aviso">Solo para venta directa</span>
      ) : null}
    </span>
  )
}
