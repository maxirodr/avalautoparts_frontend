import type { ReactNode } from 'react'
import { Chip } from '@/shared/ui/Chip'
import type { Orden } from '../api/ordenesApi'
import { dondeEsta, haceCuanto, nombreDeLaPieza, nombreDelVehiculo } from '../textos'

interface OrdenParaHacerProps {
  orden: Orden
  /** La orden se la pidieron a esta persona en particular. */
  esParaMi: boolean
  /** Los botones: «La hago», «Lista», «Rechazar». */
  children: ReactNode
}

/** Una orden en el celular: todo lo que hace falta para ir a sacarla, sin preguntar (C.5). */
export function OrdenParaHacer({ orden, esParaMi, children }: OrdenParaHacerProps) {
  const { vehiculo } = orden
  const pieza = nombreDeLaPieza(orden.pieza)
  const rp = vehiculo?.rp ?? null
  const paraQuien = [
    orden.vendedor === null ? null : `Pidió ${orden.vendedor.nombre}`,
    orden.cliente_nombre === null ? null : `para ${orden.cliente_nombre}`,
    orden.sucursal_retiro === null ? null : `la retira en ${orden.sucursal_retiro}`,
    `hace ${haceCuanto(orden.pedida_at)}`,
  ].filter((parte) => parte !== null)
  return (
    <li aria-label={rp === null ? pieza : `RP ${rp} ${pieza}`}>
      <article
        className={
          orden.cliente_esperando ? 'trabajo-orden trabajo-orden--urgente' : 'trabajo-orden'
        }
      >
        <ul className="chips">
          {orden.cliente_esperando ? (
            <li>
              <Chip tone="danger">Cliente esperando</Chip>
            </li>
          ) : null}
          {esParaMi ? (
            <li>
              <Chip>Te la pidieron a vos</Chip>
            </li>
          ) : null}
          {orden.demorada ? (
            <li>
              <Chip tone="warning">Demorada</Chip>
            </li>
          ) : null}
        </ul>
        <p className="trabajo-orden__titulo">
          {rp === null ? null : <strong className="ordenes-rp">RP {rp}</strong>}
          <strong className="trabajo-orden__pieza">{pieza}</strong>
        </p>
        <p className="trabajo-orden__donde">{dondeEsta(vehiculo, orden.ubicacion)}</p>
        {vehiculo === null ? null : <p className="ordenes-donde">{nombreDelVehiculo(vehiculo)}</p>}
        {orden.pieza.condicion_entrega === null ? null : (
          <p className="trabajo-orden__condicion">Se entrega: {orden.pieza.condicion_entrega}</p>
        )}
        {orden.nota === null ? null : <p className="trabajo-orden__nota">«{orden.nota}»</p>}
        <p className="ordenes-donde">{paraQuien.join(' · ')}</p>
        <div className="trabajo-orden__acciones">{children}</div>
      </article>
    </li>
  )
}
