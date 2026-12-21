import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Cola } from '../api/bandejaApi'
import { useBandeja, useTotales } from '../hooks/useTramites'
import { RUTA_POR_DEFINIR, RUTA_REITERATIVOS } from '../rutasDeTramites'
import { ColasDeLaBandeja } from './ColasDeLaBandeja'
import { colaDe, DESCRIPCION_DE_LA_COLA } from './colas'
import { ListadoDelDiaDialog } from './ListadoDelDiaDialog'
import { TramitesTabla } from './TramitesTabla'
import '../components/tramites.css'

/** Bajas en trámite (C.2): los dos circuitos en la misma bandeja, con cuánto lleva cada una. */
export function BandejaDeTramitesPage() {
  const [params, setParams] = useSearchParams()
  const cola = colaDe(params.get('cola'))
  const [buscar, setBuscar] = useState('')
  const [pagina, setPagina] = useState(1)
  const [subiendoListado, setSubiendoListado] = useState(false)
  const buscado = useDebounced(buscar.trim())
  const gestiona = useCan('tramites.gestionar')
  const totales = useTotales()
  const bandeja = useBandeja(cola, buscado, pagina)
  const filas = bandeja.data?.items ?? []
  const reiterativos = totales.data?.reiterativos ?? 0

  const elegirCola = (nueva: Cola) => {
    setPagina(1)
    setParams({ cola: nueva })
  }

  return (
    <Screen
      title="Bajas en trámite"
      lead="Los dos circuitos en la misma bandeja, con el tiempo que lleva cada uno"
      foot="Mientras el trámite no la habilite, la pieza se muestra igual, con el cartel de pendiente; lo que no deja es facturarla ni entregarla."
      actions={
        <>
          <Link className="button-link" to={RUTA_REITERATIVOS}>
            Reiterativos{reiterativos === 0 ? '' : ` (${reiterativos})`}
          </Link>
          <Link className="button-link" to={RUTA_POR_DEFINIR}>
            Tipo de baja por definir
          </Link>
          {gestiona ? (
            <Button
              onClick={() => {
                setSubiendoListado(true)
              }}
            >
              Subir el listado del día
            </Button>
          ) : null}
        </>
      }
      side={<ColasDeLaBandeja cola={cola} totales={totales.data} onChange={elegirCola} />}
    >
      <TextField
        label="Buscar por RP o dominio"
        type="search"
        autoComplete="off"
        maxLength={20}
        value={buscar}
        onChange={(event) => {
          setPagina(1)
          setBuscar(event.target.value)
        }}
      />
      <FormMessage message={totales.error?.message} />
      <p className="tramites-nota">
        {DESCRIPCION_DE_LA_COLA[cola]}
        {cola === 'en_camino' && totales.data !== undefined
          ? ` Con ${totales.data.en_camino_alcanza_con} resueltos antes de que lleguen, alcanza.`
          : ''}
      </p>
      {bandeja.isPending ? <LoadingState label="Cargando los trámites…" /> : null}
      {bandeja.isError ? (
        <QueryProblem error={bandeja.error} onRetry={() => void bandeja.refetch()} />
      ) : null}
      {bandeja.isSuccess && filas.length === 0 ? (
        <EmptyState
          title={
            buscado === ''
              ? 'No hay trámites en esta bandeja'
              : `Nada con «${buscado}» en esta bandeja`
          }
        />
      ) : null}
      {filas.length > 0 ? <TramitesTabla filas={filas} /> : null}
      <Pagination page={pagina} lastPage={bandeja.data?.lastPage ?? 1} onChange={setPagina} />
      {subiendoListado ? (
        <ListadoDelDiaDialog
          onClose={() => {
            setSubiendoListado(false)
          }}
        />
      ) : null}
    </Screen>
  )
}
