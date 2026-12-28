import { useState } from 'react'
import { Link } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { ExportarCasos } from '../pagos/ExportarCasos'
import { RUTA_CASO_NUEVO } from '../rutasDeCasos'
import { useCasos, useResumenDeCasos } from '../useCasos'
import { CasosTabla } from './CasosTabla'
import { FiltrosDeArriba } from './FiltrosDeArriba'
import { FiltrosConOpciones } from './FiltrosConOpciones'
import { useFiltrosDeBandeja } from './useFiltrosDeBandeja'
import '../casos.css'

/** La bandeja de casos (C.1): qué entró, en qué está cada trámite y cuál necesita algo. */
export function BandejaDeCasosPage() {
  const { filtros, filtrar, irAPagina } = useFiltrosDeBandeja()
  const [texto, setTexto] = useState(filtros.buscar)
  const casos = useCasos(filtros)
  const resumen = useResumenDeCasos()
  const daDeAlta = useCan('casos.crear')
  const veCostos = useCan('casos.ver_costos')

  if (casos.isPending) return <LoadingState label="Cargando los casos…" />
  if (casos.isError) {
    return <QueryProblem error={casos.error} onRetry={() => void casos.refetch()} />
  }
  const { items, page, lastPage, total } = casos.data

  return (
    <Screen
      title="Casos"
      lead="Qué entró, en qué está cada trámite y cuál necesita algo"
      foot={`Se muestran ${items.length} de ${total} casos.`}
      actions={
        <>
          {veCostos ? <ExportarCasos filtros={filtros} /> : null}
          {daDeAlta ? (
            <Link className="button-link button-link--primary" to={RUTA_CASO_NUEVO}>
              Nuevo caso
            </Link>
          ) : null}
        </>
      }
      side={<FiltrosConOpciones filtros={filtros} resumen={resumen.data} onFiltrar={filtrar} />}
    >
      <form
        role="search"
        className="casos-buscar"
        onSubmit={(event) => {
          event.preventDefault()
          filtrar({ buscar: texto.trim() })
        }}
      >
        <TextField
          label="Buscar por RP, dominio, número de siniestro o compañía"
          type="search"
          value={texto}
          maxLength={60}
          onChange={(event) => {
            setTexto(event.target.value)
            if (event.target.value === '') filtrar({ buscar: '' })
          }}
        />
        <Button type="submit">Buscar</Button>
      </form>
      <FiltrosDeArriba filtros={filtros} conPago={veCostos} onFiltrar={filtrar} />
      {items.length === 0 ? (
        <EmptyState title="No hay casos con esos filtros" />
      ) : (
        <CasosTabla casos={items} conPago={veCostos} />
      )}
      <Pagination page={page} lastPage={lastPage} onChange={irAPagina} />
    </Screen>
  )
}
