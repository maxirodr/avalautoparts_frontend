import { NavLink, Outlet } from 'react-router'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import { PERMISOS_DE_MOVIMIENTOS } from '@/features/ordenes/permisosDeOrdenes'
import { RUTA_MOVIMIENTOS_DE_VEHICULOS } from '@/features/ordenes/rutasDeOrdenes'
import { PERMISOS_DE_MAESTROS } from '../permisosDeCasos'
import { Screen } from '@/shared/ui/Screen'
import { RUTA_BATEAS, RUTA_LOGISTICA, RUTA_TRANSPORTES, RUTA_TRASLADOS } from '../rutasDeCasos'
import '../casos.css'

/** Logística: dónde está cada vehículo, qué se está moviendo y en qué bateas. */
export function LogisticaPage() {
  const veTransportes = useCanAny(PERMISOS_DE_MAESTROS)
  const veLosPedidos = useCanAny(PERMISOS_DE_MOVIMIENTOS)
  return (
    <Screen
      title="Logística"
      lead="Dónde está cada vehículo, cuánto le queda por desarmar, qué se mueve y con quién. Desde acá se decide cuál va al desarme de interior y cuál a compactar."
    >
      <nav className="casos-solapas" aria-label="Partes de logística">
        <NavLink end to={RUTA_LOGISTICA}>
          Dónde está cada uno
        </NavLink>
        <NavLink to={RUTA_TRASLADOS}>Traslados en curso</NavLink>
        <NavLink to={RUTA_BATEAS}>Bateas</NavLink>
        {veLosPedidos ? (
          <NavLink to={RUTA_MOVIMIENTOS_DE_VEHICULOS}>Pedidos a las grúas</NavLink>
        ) : null}
        {veTransportes ? <NavLink to={RUTA_TRANSPORTES}>Transportes</NavLink> : null}
      </nav>
      <Outlet />
    </Screen>
  )
}
