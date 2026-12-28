import { NavLink, Outlet } from 'react-router'
import { QuienRecibeElReclamoDeFacturas } from '@/features/avisos/suscripciones/QuienRecibeElReclamoDeFacturas'
import { Screen } from '@/shared/ui/Screen'
import { RUTA_ORDENES_DE_PAGO, RUTA_PAGOS } from '../rutasDeCasos'
import '../casos.css'

/** Lo que se les debe y se les pagó a los proveedores de los vehículos. */
export function PagosPage() {
  return (
    <Screen title="Pagos" lead="Las facturas de los proveedores y las órdenes con que se pagan">
      <nav className="casos-solapas" aria-label="Partes de pagos">
        <NavLink end to={RUTA_PAGOS}>
          Facturas
        </NavLink>
        <NavLink to={RUTA_ORDENES_DE_PAGO}>Órdenes de pago</NavLink>
      </nav>
      <Outlet />
      <QuienRecibeElReclamoDeFacturas />
    </Screen>
  )
}
