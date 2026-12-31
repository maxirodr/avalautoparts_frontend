import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { rangoDeAnios } from './equivalenciaForm'
import type { Equivalencia } from './equivalenciasApi'

interface TablaDeEquivalenciasProps {
  equivalencias: readonly Equivalencia[]
  /** Sin ellos, la tabla es de solo lectura. */
  onEditar?: (equivalencia: Equivalencia) => void
  onEliminar?: (equivalencia: Equivalencia) => void
}

const COLUMNAS: readonly Column<Equivalencia>[] = [
  { header: 'Código', cell: ({ codigo }) => <strong>{codigo}</strong> },
  {
    header: 'Pieza',
    cell: ({ pieza, descripcion }) => (
      <>
        {pieza.nombre ?? 'Pieza que ya no está en el catálogo'}
        {descripcion === null ? null : <span className="equivalencias__nota">{descripcion}</span>}
      </>
    ),
  },
  {
    header: 'Les sirve a',
    cell: ({ modelos }) => (
      <ul className="equivalencias__modelos">
        {modelos.map((modelo) => (
          <li key={`${modelo.modelo_id}-${modelo.anio_desde}`}>
            {[modelo.marca, modelo.modelo].filter((dato) => dato !== null).join(' ') ||
              'Modelo que ya no existe'}{' '}
            · {rangoDeAnios(modelo)}
            {modelo.nota === null ? null : (
              <span className="equivalencias__nota">{modelo.nota}</span>
            )}
          </li>
        ))}
      </ul>
    ),
  },
]

export function TablaDeEquivalencias(props: TablaDeEquivalenciasProps) {
  const { equivalencias, onEditar, onEliminar } = props
  const columnas =
    onEditar === undefined || onEliminar === undefined
      ? COLUMNAS
      : [
          ...COLUMNAS,
          {
            header: 'Cambiar',
            cell: (equivalencia: Equivalencia) => (
              <span className="equivalencias__acciones">
                <Button
                  aria-label={`Editar el código ${equivalencia.codigo}`}
                  onClick={() => {
                    onEditar(equivalencia)
                  }}
                >
                  Editar
                </Button>
                <Button
                  className="button--danger"
                  aria-label={`Eliminar el código ${equivalencia.codigo}`}
                  onClick={() => {
                    onEliminar(equivalencia)
                  }}
                >
                  Eliminar
                </Button>
              </span>
            ),
          },
        ]
  return (
    <DataTable
      label="Códigos de equivalencia"
      columns={columnas}
      rows={equivalencias}
      rowKey={({ uuid }) => uuid}
    />
  )
}
