import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Chip } from '@/shared/ui/Chip'
import { rutaDePieza } from '../rutasDeStock'
import type { UnidadConDetalle } from './compactacionApi'
import { CuentasDeLaUnidad } from './CuentasDeLaUnidad'
import { EstadoDeLaMarca } from './EstadoDeLaMarca'
import { Pendientes } from './Pendientes'
import { ESTADO_COMERCIAL, queParte } from './textos'

interface UnidadDelDetalleProps {
  unidad: UnidadConDetalle
  /** Lo que se puede hacer con esa unidad. */
  children: ReactNode
}

const siONo = (valor: boolean) => (valor ? 'Sí' : 'No')

/** El vehículo entero o una parte del partido: lo que el servidor controla y lo que sigue puesto, pieza por pieza. */
export function UnidadDelDetalle({ unidad, children }: UnidadDelDetalleProps) {
  const { controles, sigue_puesto: puestas } = unidad
  return (
    <section className="compactacion__tarjeta" aria-label={queParte(unidad)}>
      <h2 className="compactacion__titulo">
        {queParte(unidad)}
        <span className="compactacion__nota">
          Está en {unidad.donde_esta ?? 'ningún lugar cargado'}
        </span>
      </h2>
      <CuentasDeLaUnidad piezas={unidad.piezas} />
      <dl className="compactacion__controles" aria-label="Lo que se controla antes de marcarlo">
        <div>
          <dt>Dado de baja</dt>
          <dd>{siONo(controles.dado_de_baja)}</dd>
        </div>
        <div>
          <dt>Trámite de las piezas finalizado</dt>
          <dd>{siONo(controles.tramite_finalizado)}</dd>
        </div>
        <div>
          <dt>Piezas puestas señadas, comprometidas o vendidas</dt>
          <dd>{controles.piezas_comprometidas}</dd>
        </div>
        <div>
          <dt>Órdenes de desarme abiertas</dt>
          <dd>{controles.ordenes_abiertas}</dd>
        </div>
      </dl>
      <Pendientes controles={controles} />
      <h3>Lo que sigue puesto</h3>
      {puestas.length === 0 ? (
        <p className="compactacion__nota">No le queda ninguna pieza puesta.</p>
      ) : (
        <ul className="compactacion__piezas" aria-label={`Sigue puesto: ${queParte(unidad)}`}>
          {puestas.map((pieza) => (
            <li key={pieza.uuid}>
              <Link to={rutaDePieza(pieza.uuid)}>{pieza.nombre}</Link>
              <span className="compactacion__nota">{pieza.identificacion}</span>
              {ESTADO_COMERCIAL[pieza.estado_comercial] === null ? null : (
                <Chip tone="danger">{ESTADO_COMERCIAL[pieza.estado_comercial]}</Chip>
              )}
              {pieza.con_orden_abierta ? <Chip tone="warning">Con orden abierta</Chip> : null}
            </li>
          ))}
        </ul>
      )}
      {unidad.compactacion === null ? null : (
        <EstadoDeLaMarca compactacion={unidad.compactacion} dondeEsta={unidad.donde_esta} />
      )}
      <div className="compactacion__acciones">{children}</div>
    </section>
  )
}
