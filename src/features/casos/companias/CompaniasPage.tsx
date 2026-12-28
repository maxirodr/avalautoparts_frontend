import { useCan } from '@/app/permissions/PermissionsContext'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import type { Compania } from '../api/companiasApi'
import { rutaDeCompania } from '../rutasDeCasos'
import { CompaniaDialog } from './CompaniaDialog'
import { useCompanias } from './useCompanias'

const COLUMNAS: readonly Column<Compania>[] = [
  {
    header: 'Compañía',
    cell: ({ uuid, razon_social, cuit }) => (
      <>
        <Link className="data-table__link" to={rutaDeCompania(uuid)}>
          {razon_social}
        </Link>
        <span className="data-table__muted">{cuit === null ? null : `CUIT ${cuit}`}</span>
      </>
    ),
  },
  { header: 'Correos', cell: ({ emails }) => (emails ?? []).join(', ') || '—' },
  { header: 'Teléfono', cell: ({ telefono }) => telefono ?? '—' },
  {
    header: 'Estado',
    cell: ({ activo }) =>
      activo ? <Chip tone="success">En uso</Chip> : <Chip tone="muted">Dada de baja</Chip>,
  },
]

/** Las compañías con sus tramitadores: a quién se le compra y a quién se le avisa. */
export function CompaniasPage() {
  const navigate = useNavigate()
  const edita = useCan('casos.companias')
  const [texto, setTexto] = useState('')
  const [pagina, setPagina] = useState(1)
  const [sumando, setSumando] = useState(false)
  const companias = useCompanias(useDebounced(texto.trim()), pagina)

  if (companias.isPending) return <LoadingState label="Cargando las compañías…" />
  if (companias.isError) {
    return <QueryProblem error={companias.error} onRetry={() => void companias.refetch()} />
  }
  const { items, lastPage } = companias.data

  return (
    <Screen
      title="Compañías"
      lead="Sus datos, sus tramitadores y a quién le llega cada aviso"
      actions={
        edita ? (
          <Button
            className="button--primary"
            onClick={() => {
              setSumando(true)
            }}
          >
            Sumar una compañía
          </Button>
        ) : undefined
      }
    >
      <TextField
        label="Buscar por razón social o CUIT"
        type="search"
        value={texto}
        onChange={(event) => {
          setTexto(event.target.value)
          setPagina(1)
        }}
      />
      {items.length === 0 ? (
        <EmptyState title="No hay compañías con esa búsqueda" />
      ) : (
        <DataTable label="Compañías" columns={COLUMNAS} rows={items} rowKey={({ uuid }) => uuid} />
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
      {sumando ? (
        <CompaniaDialog
          compania={null}
          onClose={() => {
            setSumando(false)
          }}
          onDone={(aviso, { uuid }) =>
            void navigate(rutaDeCompania(uuid), { state: { aviso, problema: null } })
          }
        />
      ) : null}
    </Screen>
  )
}
