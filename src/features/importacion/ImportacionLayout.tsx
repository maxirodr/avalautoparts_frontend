import { NavLink, Outlet, useParams } from 'react-router'
import { Screen } from '@/shared/ui/Screen'
import {
  RUTA_DIA_DEL_CAMBIO,
  RUTA_IMPORTACION,
  RUTA_REGISTRO,
  RUTA_VENTAS_PENDIENTES,
  rutaDeLaCorrida,
} from './rutasDeImportacion'
import './importacion.css'

/** La herramienta de importación (§10): una solapa por tarea. */
export function ImportacionLayout() {
  const { uuid } = useParams()
  return (
    <Screen
      title="Herramienta de importación"
      lead="Se sube la planilla, se revisa fila por fila y se confirma. Lo que no entra derecho queda señalado para revisar, sin cortar la carga."
    >
      <nav className="importacion-solapas" aria-label="Partes de la importación">
        <NavLink end to={RUTA_IMPORTACION}>
          Subir planilla
        </NavLink>
        {uuid === undefined ? null : <NavLink to={rutaDeLaCorrida(uuid)}>Vista previa</NavLink>}
        <NavLink end to={RUTA_REGISTRO}>
          Registro de corridas
        </NavLink>
        <NavLink to={RUTA_VENTAS_PENDIENTES}>Ventas para resolver</NavLink>
        <NavLink to={RUTA_DIA_DEL_CAMBIO}>Día del cambio</NavLink>
      </nav>
      <Outlet />
    </Screen>
  )
}
