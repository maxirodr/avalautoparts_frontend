import { NavLink, Outlet, useParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { FichaDelCaso } from '../api/fichaApi'
import { useAvisoDePantalla } from '../componentes/avisoDePantalla'
import { ChipDeEstado } from '../componentes/ChipDeEstado'
import { nombreDelVehiculo, rpDelCaso } from '../componentes/nombreDelVehiculo'
import {
  rutaDeAvisosDelCaso,
  rutaDelCaso,
  rutaDeDocumentos,
  rutaDePagosDelCaso,
  rutaDeTrasladosDelCaso,
} from '../rutasDeCasos'
import { useFichaDelCaso } from '../useCasos'
import { SituacionDelCaso } from './SituacionDelCaso'
import '../casos.css'

/** La ficha del caso (C.1): la cabecera con el RP y una solapa por tema. */
export function FichaDelCasoLayout() {
  const { uuid = '' } = useParams()
  const ficha = useFichaDelCaso(uuid)
  const aviso = useAvisoDePantalla()
  const veCostos = useCan('casos.ver_costos')

  if (ficha.isPending) return <LoadingState label="Cargando el caso…" />
  if (ficha.isError) {
    return <QueryProblem error={ficha.error} onRetry={() => void ficha.refetch()} />
  }
  return (
    <article className="screen">
      <CabeceraDelCaso ficha={ficha.data} />
      <SituacionDelCaso caso={ficha.data} />
      <nav className="casos-solapas" aria-label="Partes del caso">
        <NavLink end to={rutaDelCaso(uuid)}>
          Ficha
        </NavLink>
        <NavLink to={rutaDeDocumentos(uuid)}>Documentos y fotos</NavLink>
        <NavLink to={rutaDeTrasladosDelCaso(uuid)}>Traslados</NavLink>
        {veCostos ? <NavLink to={rutaDePagosDelCaso(uuid)}>Pagos y gastos</NavLink> : null}
        <NavLink to={rutaDeAvisosDelCaso(uuid)}>Avisos al tramitador</NavLink>
      </nav>
      <FormMessage tone="success" message={aviso?.aviso} />
      <FormMessage message={aviso?.problema} />
      <Outlet context={ficha.data} />
    </article>
  )
}

function CabeceraDelCaso({ ficha }: { ficha: FichaDelCaso }) {
  const { rp, vehiculo, compania, numero_siniestro, estado, donde, tramite, complicado } = ficha
  const detalle = [
    vehiculo?.combustible?.nombre,
    compania === null ? null : `Compañía: ${compania.razon_social}`,
    numero_siniestro === null ? null : `Siniestro ${numero_siniestro}`,
  ].filter(Boolean)

  return (
    <header className="casos-cabecera">
      <h1 className="casos-cabecera__rp">
        <span>RP</span> {rpDelCaso(rp)}
      </h1>
      <div>
        <p className="casos-cabecera__vehiculo">
          {nombreDelVehiculo({
            marca: vehiculo?.marca?.nombre ?? null,
            modelo: vehiculo?.modelo?.nombre ?? null,
          })}{' '}
          {vehiculo?.anio}
        </p>
        <p className="casos-cabecera__detalle">{detalle.join(' · ')}</p>
      </div>
      <div className="chips">
        <ChipDeEstado estado={estado} />
        {donde === null ? null : <Chip tone="muted">{donde}</Chip>}
        {tramite === null ? null : <ChipDeEstado estado={tramite} />}
        {complicado ? <Chip tone="danger">Caso complicado</Chip> : null}
      </div>
    </header>
  )
}
