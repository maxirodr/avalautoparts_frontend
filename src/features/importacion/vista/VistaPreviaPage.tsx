import { useParams } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { fecha } from '@/shared/format/fecha'
import { Chip } from '@/shared/ui/Chip'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { DetalleDeLaCorrida } from '../api/corridasApi'
import { useCorrida } from '../hooks/useImportacion'
import { estadoDeLaCorrida } from '../textos'
import { ConfirmarImportacion } from './ConfirmarImportacion'
import { ConteosDeLaCorrida, MotivosDeLaCorrida } from './ConteosDeLaCorrida'
import { FilasDeLaCorrida } from './FilasDeLaCorrida'

/** La vista previa de una corrida: qué entra, qué hay que revisar y por qué. */
export function VistaPreviaPage() {
  const { uuid = '' } = useParams()
  const corrida = useCorrida(uuid)

  if (corrida.isPending) return <LoadingState label="Cargando la vista previa…" />
  if (corrida.isError) {
    return <QueryProblem error={corrida.error} onRetry={() => void corrida.refetch()} />
  }
  const datos = corrida.data
  return (
    <section className="importacion-tarea" aria-labelledby="importacion-vista">
      <h2 id="importacion-vista">Vista previa: {datos.tipo_nombre}</h2>
      <p>{detalle(datos).join(' · ')}</p>
      <div>
        <Chip tone={datos.estado === 'aplicada' ? 'success' : 'info'}>
          {estadoDeLaCorrida(datos.estado)}
        </Chip>
      </div>
      <ConteosDeLaCorrida corrida={datos} />
      <MotivosDeLaCorrida
        titulo="Por qué hay filas para revisar"
        motivos={datos.rechazos_por_motivo}
      />
      <MotivosDeLaCorrida titulo="Avisos de lo que entró" motivos={datos.avisos_por_motivo} />
      <ConfirmarImportacion corrida={datos} />
      <FilasDeLaCorrida uuid={datos.uuid} />
    </section>
  )
}

function detalle({ archivo, hoja, lugar, desde, subida_at, aplicada_at }: DetalleDeLaCorrida) {
  return [
    archivo,
    hoja === null ? null : `Hoja ${hoja}`,
    lugar,
    desde === null ? null : `Desde el ${fecha(desde)}`,
    subida_at === null ? null : `Subida ${cuando(subida_at)}`,
    aplicada_at === null ? null : `Cargada ${cuando(aplicada_at)}`,
  ].filter((parte) => parte !== null)
}
