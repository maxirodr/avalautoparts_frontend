import type { ReactNode } from 'react'
import { Chip } from '@/shared/ui/Chip'
import type { Unidad } from './compactacionApi'
import { CuentasDeLaUnidad } from './CuentasDeLaUnidad'
import { EstadoDeLaMarca } from './EstadoDeLaMarca'
import { Pendientes } from './Pendientes'
import { nombreDeLaUnidad, queParte, rpDe } from './textos'

interface UnidadEnLaListaProps {
  unidad: Unidad
  /** Los botones y enlaces de esa unidad. */
  children: ReactNode
}

/** Un vehículo (o una parte del partido) en la lista: qué es, dónde está, sus cuentas y cómo quedó. */
export function UnidadEnLaLista({ unidad, children }: UnidadEnLaListaProps) {
  return (
    <li className="compactacion__tarjeta" aria-label={nombreDeLaUnidad(unidad)}>
      <p className="compactacion__titulo">
        <strong className="compactacion__rp">{rpDe(unidad)}</strong>
        {unidad.vehiculo === null ? null : <strong>{unidad.vehiculo}</strong>}
        {unidad.dominio === null ? null : <span>{unidad.dominio}</span>}
        {unidad.parte === null ? null : <Chip tone="muted">{queParte(unidad)}</Chip>}
      </p>
      <p className="compactacion__nota">Está en {unidad.donde_esta ?? 'ningún lugar cargado'}</p>
      <CuentasDeLaUnidad piezas={unidad.piezas} />
      {unidad.compactacion === null ? (
        <Pendientes controles={unidad.controles} />
      ) : (
        <EstadoDeLaMarca compactacion={unidad.compactacion} dondeEsta={unidad.donde_esta} />
      )}
      <div className="compactacion__acciones">{children}</div>
    </li>
  )
}
