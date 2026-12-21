import { useState } from 'react'
import { Pagination } from '@/shared/ui/Pagination'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { EnviosTabla } from '../componentes/EnviosTabla'
import { useEnviosDeCompania } from './useCompanias'

export function EnviosDeLaCompania({ compania }: { compania: number }) {
  const [pagina, setPagina] = useState(1)
  const envios = useEnviosDeCompania(compania, pagina)
  return (
    <section className="casos-parte" aria-labelledby="envios">
      <h2 id="envios" className="casos-subtitulo">
        Lo que se le avisó
      </h2>
      {envios.isPending ? <LoadingState label="Cargando lo que se avisó…" /> : null}
      {envios.isError ? (
        <QueryProblem error={envios.error} onRetry={() => void envios.refetch()} />
      ) : null}
      {envios.data?.items.length === 0 ? <p>Todavía no se le mandó ningún aviso.</p> : null}
      {envios.data === undefined || envios.data.items.length === 0 ? null : (
        <>
          <EnviosTabla label="Avisos a la compañía" envios={envios.data.items} />
          <Pagination page={pagina} lastPage={envios.data.lastPage} onChange={setPagina} />
        </>
      )}
    </section>
  )
}
