import { SideFilter } from '@/shared/ui/SideFilter'
import type { FiltrosDeCasos, OpcionesDeCasos, ResumenDeCasos } from '../api/casosApi'

interface FiltrosDelCostadoProps {
  filtros: FiltrosDeCasos
  opciones: OpcionesDeCasos
  resumen: ResumenDeCasos | undefined
  onFiltrar: (cambios: Partial<Record<Exclude<keyof FiltrosDeCasos, 'page'>, string>>) => void
}

const COMPLICADOS = 'complicados'
const EN_CURSO = ['por_identificar', 'activo']

/** El costado de la bandeja: por estado, por el último movimiento, por compañía y por predio. */
export function FiltrosDelCostado({
  filtros,
  opciones,
  resumen,
  onFiltrar,
}: FiltrosDelCostadoProps) {
  const enCurso =
    resumen === undefined
      ? undefined
      : EN_CURSO.reduce((suma, estado) => suma + (resumen.estados[estado] ?? 0), 0)
  const cuantos = (total: number | undefined) => (resumen === undefined ? undefined : (total ?? 0))

  return (
    <div className="casos-filtros">
      <SideFilter
        title="Estado del caso"
        value={filtros.complicado === '1' ? COMPLICADOS : filtros.estado}
        options={[
          { value: '', label: 'En curso', count: enCurso },
          { value: COMPLICADOS, label: 'Complicados', count: resumen?.complicados },
          ...opciones.estados
            .filter(({ valor }) => valor !== 'activo')
            .map(({ valor, etiqueta }) => ({
              value: valor,
              label: etiqueta,
              count: cuantos(resumen?.estados[valor]),
            })),
        ]}
        onChange={(valor) => {
          const complicado = valor === COMPLICADOS
          onFiltrar({ estado: complicado ? '' : valor, complicado: complicado ? '1' : '' })
        }}
      />
      <SideFilter
        title="En qué está"
        value={filtros.movimiento}
        options={[
          { value: '', label: 'Todos' },
          ...opciones.movimientos
            .map(({ valor, etiqueta }) => ({
              value: valor,
              label: etiqueta,
              count: cuantos(resumen?.movimientos[valor]),
            }))
            .filter(({ value, count }) => value === filtros.movimiento || count !== 0),
        ]}
        onChange={(movimiento) => {
          onFiltrar({ movimiento })
        }}
      />
      <SideFilter
        title="Compañía"
        value={filtros.compania}
        options={[
          { value: '', label: 'Todas' },
          ...(resumen?.companias ?? []).map(({ uuid, razon_social, total }) => ({
            value: uuid,
            label: razon_social,
            count: total,
          })),
        ]}
        onChange={(compania) => {
          onFiltrar({ compania })
        }}
      />
      <SideFilter
        title="Predio"
        value={filtros.ubicacion}
        options={[
          { value: '', label: 'Todos' },
          ...(resumen?.ubicaciones ?? []).map(({ uuid, nombre, total }) => ({
            value: uuid,
            label: nombre,
            count: total,
          })),
        ]}
        onChange={(ubicacion) => {
          onFiltrar({ ubicacion })
        }}
      />
    </div>
  )
}
