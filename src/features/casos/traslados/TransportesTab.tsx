import { useCan } from '@/app/permissions/PermissionsContext'
import { useState } from 'react'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import type { Transporte } from '../api/trasladosApi'
import { TransporteDialog } from './TransporteDialog'
import { useTransportes } from './useTraslados'

/** Las grúas y los transportes: de esta lista se eligen, no se escriben a mano. */
export function TransportesTab() {
  const edita = useCan('casos.companias')
  const [texto, setTexto] = useState('')
  const [pagina, setPagina] = useState(1)
  const [abierto, setAbierto] = useState<Transporte | 'nuevo' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const transportes = useTransportes(useDebounced(texto.trim()), pagina)

  if (transportes.isPending) return <LoadingState label="Cargando los transportes…" />
  if (transportes.isError) {
    return <QueryProblem error={transportes.error} onRetry={() => void transportes.refetch()} />
  }
  const { items, lastPage } = transportes.data
  const abrir = (cual: Transporte | 'nuevo') => () => {
    setAviso(null)
    setAbierto(cual)
  }
  const datos: readonly Column<Transporte>[] = [
    { header: 'Transporte', cell: ({ razon_social }) => razon_social },
    { header: 'De quién es', cell: ({ propio }) => (propio ? 'Propio' : 'De un tercero') },
    { header: 'Teléfono', cell: ({ telefono }) => telefono ?? '—' },
    {
      header: 'Estado',
      cell: ({ activo }) =>
        activo ? <Chip tone="success">En uso</Chip> : <Chip tone="muted">Dado de baja</Chip>,
    },
  ]
  const columnas: readonly Column<Transporte>[] = !edita
    ? datos
    : [
        ...datos,
        {
          header: 'Cambios',
          cell: (transporte) => (
            <Button aria-label={`Cambiar ${transporte.razon_social}`} onClick={abrir(transporte)}>
              Cambiar
            </Button>
          ),
        },
      ]

  return (
    <>
      <FormMessage tone="success" message={aviso} />
      {edita ? (
        <div className="screen__actions">
          <Button className="button--primary" onClick={abrir('nuevo')}>
            Sumar un transporte
          </Button>
        </div>
      ) : null}
      <TextField
        label="Buscar un transporte"
        type="search"
        value={texto}
        onChange={(event) => {
          setTexto(event.target.value)
          setPagina(1)
        }}
      />
      {items.length === 0 ? (
        <EmptyState title="No hay transportes con esa búsqueda" />
      ) : (
        <DataTable
          label="Transportes"
          columns={columnas}
          rows={items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
      {abierto === null ? null : (
        <TransporteDialog
          transporte={abierto === 'nuevo' ? null : abierto}
          onClose={() => {
            setAbierto(null)
          }}
          onDone={(mensaje) => {
            setAbierto(null)
            setAviso(mensaje)
          }}
        />
      )}
    </>
  )
}
