import { NavLink, Outlet } from 'react-router'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import { PERMISOS_DE_MAESTROS } from '../permisosDeCasos'
import { Screen } from '@/shared/ui/Screen'
import { RUTA_BATEAS, RUTA_LOGISTICA, RUTA_TRANSPORTES, RUTA_TRASLADOS } from '../rutasDeCasos'
import '../casos.css'

/** Logística: dónde está cada vehículo, qué se está moviendo y en qué bateas. */
export function LogisticaPage() {
  const veTransportes = useCanAny(PERMISOS_DE_MAESTROS)
  return (
    <Screen title="Logística" lead="Dónde está cada vehículo, qué se mueve y con quién">
      <nav className="casos-solapas" aria-label="Partes de logística">
        <NavLink end to={RUTA_LOGISTICA}>
          Dónde está cada uno
        </NavLink>
        <NavLink to={RUTA_TRASLADOS}>Traslados en curso</NavLink>
        <NavLink to={RUTA_BATEAS}>Bateas</NavLink>
        {veTransportes ? <NavLink to={RUTA_TRANSPORTES}>Transportes</NavLink> : null}
      </nav>
      <Outlet />
    </Screen>
  )
}
