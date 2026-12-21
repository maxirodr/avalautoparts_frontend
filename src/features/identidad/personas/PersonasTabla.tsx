import { Link } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import { rutaDePersona } from '../session/navegacionDeSesion'
import type { Persona } from './personasApi'

const COLUMNAS: readonly Column<Persona>[] = [
  {
    header: 'Persona',
    cell: ({ uuid, nombre, usuario }) => (
      <>
        <Link className="data-table__link" to={rutaDePersona(uuid)}>
          {nombre}
        </Link>
        <span className="data-table__muted">{usuario}</span>
      </>
    ),
  },
  {
    header: 'Roles',
    cell: ({ roles }) =>
      roles.length === 0 ? (
        'Sin rol'
      ) : (
        <ul className="chips">
          {roles.map(({ uuid, nombre }) => (
            <li key={uuid}>
              <Chip>{nombre}</Chip>
            </li>
          ))}
        </ul>
      ),
  },
  {
    header: 'Sucursal',
    cell: ({ sucursales }) =>
      sucursales.length === 0 ? 'Todas' : sucursales.map(({ nombre }) => nombre).join(', '),
  },
  {
    header: 'Último ingreso',
    cell: ({ ultimo_acceso_at }) =>
      ultimo_acceso_at === null ? 'Todavía no entró' : cuando(ultimo_acceso_at),
  },
  {
    header: 'Estado',
    cell: ({ activo }) => <EstadoDeAcceso activo={activo} />,
  },
]

export function EstadoDeAcceso({ activo }: { activo: boolean }) {
  return <Chip tone={activo ? 'success' : 'muted'}>{activo ? 'Con acceso' : 'Sin acceso'}</Chip>
}

export function PersonasTabla({ personas }: { personas: readonly Persona[] }) {
  return (
    <DataTable
      label="Personas"
      columns={COLUMNAS}
      rows={personas}
      rowKey={(persona) => persona.uuid}
    />
  )
}
