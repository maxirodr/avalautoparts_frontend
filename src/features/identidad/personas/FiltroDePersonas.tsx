import { SideFilter } from '@/shared/ui/SideFilter'
import { useResumenDePersonas } from './usePersonas'

export const CON_ACCESO = 'con_acceso'
export const TODAS = 'todas'

interface FiltroDePersonasProps {
  estado: string
  sucursal: string
  onEstado: (estado: string) => void
  onSucursal: (sucursal: string) => void
}

/** El costado de Usuarios: con o sin acceso y por sucursal, con las cantidades del servidor. */
export function FiltroDePersonas(props: FiltroDePersonasProps) {
  const { data: resumen } = useResumenDePersonas()
  return (
    <div>
      <SideFilter
        title="Personas"
        value={props.estado}
        onChange={props.onEstado}
        options={[
          { value: CON_ACCESO, label: 'Con acceso', count: resumen?.con_acceso },
          { value: 'sin_acceso', label: 'Sin acceso', count: resumen?.sin_acceso },
          { value: TODAS, label: 'Todas', count: resumen?.todas },
        ]}
      />
      {resumen === undefined ? null : (
        <SideFilter
          title="Por sucursal"
          value={props.sucursal}
          onChange={(sucursal) => {
            // Tocar la que ya está elegida la saca.
            props.onSucursal(sucursal === props.sucursal ? '' : sucursal)
          }}
          options={resumen.por_sucursal.map(({ uuid, nombre, personas }) => ({
            value: uuid,
            label: nombre,
            count: personas,
          }))}
        />
      )}
    </div>
  )
}
