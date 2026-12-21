import { NavLink, Outlet } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Screen } from '@/shared/ui/Screen'
import { RUTA_BATEAS, RUTA_LOGISTICA, RUTA_TRANSPORTES, RUTA_TRASLADOS } from '../rutasDeCasos'
import '../casos.css'

/** Logística: dónde está cada vehículo, qué se está moviendo y en qué bateas. */
export function LogisticaPage() {
  const administraTransportes = useCan('casos.companias')
  return (
    <Screen title="Logística" lead="Dónde está cada vehículo, qué se mueve y con quién">
      <nav className="casos-solapas" aria-label="Partes de logística">
        <NavLink end to={RUTA_LOGISTICA}>
          Dónde está cada uno
        </NavLink>
        <NavLink to={RUTA_TRASLADOS}>Traslados en curso</NavLink>
        <NavLink to={RUTA_BATEAS}>Bateas</NavLink>
        {administraTransportes ? <NavLink to={RUTA_TRANSPORTES}>Transportes</NavLink> : null}
      </nav>
      <Outlet />
    </Screen>
  )
}
