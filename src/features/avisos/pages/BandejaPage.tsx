import { useState } from 'react'
import { Link } from 'react-router'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { SideFilter } from '@/shared/ui/SideFilter'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Aviso } from '../api/avisosApi'
import {
  useBandeja,
  useMarcarLeido,
  useMarcarTodosLeidos,
  useResumenDeAvisos,
} from '../hooks/useAvisos'
import { rutaDelOrigen } from '../origenDelAviso'
import '../components/avisos.css'

const SIN_LEER = 'sin-leer'

/** La bandeja de avisos (C.0): lo que le tiene que llegar a cada persona, dentro del sistema. */
export function BandejaPage() {
  const perfil = usePerfil()
  const [bandeja, setBandeja] = useState(SIN_LEER)
  const [pagina, setPagina] = useState(1)
  const soloSinLeer = bandeja === SIN_LEER
  const avisos = useBandeja(soloSinLeer, pagina)
  const resumen = useResumenDeAvisos()
  const marcar = useMarcarLeido()
  const marcarTodos = useMarcarTodosLeidos()

  if (avisos.isPending) return <LoadingState label="Cargando los avisos…" />
  if (avisos.isError) {
    return <QueryProblem error={avisos.error} onRetry={() => void avisos.refetch()} />
  }
  const columnas: readonly Column<Aviso>[] = [
    {
      header: 'Qué pasó',
      cell: (aviso) => {
        const origen = rutaDelOrigen(aviso.sujeto, perfil)
        return (
          <>
            {origen === null ? aviso.titulo : <Link to={origen}>{aviso.titulo}</Link>}
            <p className="aviso-cuerpo">{aviso.cuerpo}</p>
          </>
        )
      },
    },
    { header: 'Cuándo', cell: ({ created_at }) => cuando(created_at) },
    {
      header: 'Estado',
      cell: ({ uuid, titulo, leido }) =>
        leido ? (
          <Chip tone="muted">Leído</Chip>
        ) : (
          <Button
            aria-label={`Marcar como leído: ${titulo}`}
            disabled={marcar.isPending}
            onClick={() => {
              marcar.mutate(uuid)
            }}
          >
            Marcar como leído
          </Button>
        ),
    },
  ]
  const { items, lastPage } = avisos.data
  // Al marcar los últimos de la página, esa página deja de existir.
  if (!avisos.isPlaceholderData && pagina > lastPage) setPagina(lastPage)
  const sinLeer = resumen.data?.no_leidos

  return (
    <Screen
      title="Avisos"
      lead="Lo que pasó y te toca saber"
      foot="Los avisos viven dentro del sistema. Si querés recibirlos también por correo, lo activás en Mi cuenta."
      actions={
        <Button
          disabled={sinLeer === 0 || marcarTodos.isPending}
          onClick={() => {
            marcarTodos.mutate()
          }}
        >
          Marcar todos como leídos
        </Button>
      }
      side={
        <SideFilter
          title="Bandeja"
          value={bandeja}
          onChange={(valor) => {
            setBandeja(valor)
            setPagina(1)
          }}
          options={[
            { value: SIN_LEER, label: 'Sin leer', count: sinLeer },
            { value: 'todos', label: 'Todos' },
          ]}
        />
      }
    >
      <FormMessage message={marcar.error?.message ?? marcarTodos.error?.message} />
      <FormMessage tone="success" message={marcarTodos.data?.message} />
      {items.length === 0 ? (
        <EmptyState
          title={soloSinLeer ? 'No tenés avisos sin leer' : 'Todavía no te llegó ningún aviso'}
        />
      ) : (
        <DataTable label="Avisos" columns={columnas} rows={items} rowKey={({ uuid }) => uuid} />
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
    </Screen>
  )
}
