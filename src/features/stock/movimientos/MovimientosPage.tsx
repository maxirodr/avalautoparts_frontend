import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { z } from 'zod'
import { useCan } from '@/app/permissions/PermissionsContext'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { cuando } from '@/shared/format/cuando'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { SelectField } from '@/shared/ui/SelectField'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RUTA_REMITO_NUEVO, rutaDeRemito } from '../rutasDeStock'
import { ESTADO_DE_REMITO } from './remito'
import { CLAVE_REMITOS, fetchRemitos, type Sentido } from './remitosApi'
import { useLugaresDeRemito } from './useLugaresDeRemito'
import './movimientos.css'

const SENTIDOS: readonly { value: Sentido; label: string }[] = [
  { value: 'salen', label: 'Los que salen de ahí' },
  { value: 'llegan', label: 'Los que llegan ahí' },
]
/** Lo que deja dicho la pantalla del remito al volver (por ejemplo, que se descartó). */
const avisoSchema = z.object({ aviso: z.string() })
const esSentido = (valor: string): valor is Sentido => valor === 'salen' || valor === 'llegan'

/** El movimiento entre sucursales (C.4): los remitos internos que salen y los que llegan. */
export function MovimientosPage() {
  const mueve = useCan('stock.mover')
  const recibe = useCan('stock.recibir_movimiento')
  const sucursal = usePerfil()?.sucursal?.uuid ?? ''
  // Quien trabaja empieza por lo de su lugar; quien solo mira, por todo.
  const [lugar, setLugar] = useState(mueve || recibe ? sucursal : '')
  const [sentido, setSentido] = useState<Sentido>(mueve ? 'salen' : 'llegan')
  const [pagina, setPagina] = useState(1)
  const lugares = useLugaresDeRemito()
  const aviso = avisoSchema.safeParse(useLocation().state)
  const elegido = lugares.data?.some(({ uuid }) => uuid === lugar) === true ? lugar : ''
  const filtro = elegido === '' ? null : { ubicacion: elegido, direccion: sentido }
  const remitos = useQuery({
    queryKey: [...CLAVE_REMITOS, 'lista', filtro, pagina],
    queryFn: () => fetchRemitos(filtro, pagina),
    placeholderData: keepPreviousData,
    enabled: lugares.data !== undefined,
  })

  return (
    <Screen
      title="Movimiento entre sucursales"
      lead="Las piezas que van de un lugar a otro, con su remito interno. Lo que no llega a destino queda como diferencia."
      actions={
        mueve ? (
          <Link className="button-link button-link--primary" to={RUTA_REMITO_NUEVO}>
            Armar un remito
          </Link>
        ) : undefined
      }
    >
      <FormMessage tone="success" message={aviso.success ? aviso.data.aviso : null} />
      {lugares.isError ? (
        <QueryProblem error={lugares.error} onRetry={() => void lugares.refetch()} />
      ) : null}
      {lugares.data === undefined ? null : (
        <div className="movimientos__filtros">
          <SelectField
            label="Lugar"
            placeholder="Todos los lugares"
            options={lugares.data.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
            value={elegido}
            onChange={(event) => {
              setLugar(event.target.value)
              setPagina(1)
            }}
          />
          {elegido === '' ? null : (
            <SelectField
              label="Qué remitos"
              options={SENTIDOS}
              value={sentido}
              onChange={(event) => {
                if (esSentido(event.target.value)) setSentido(event.target.value)
                setPagina(1)
              }}
            />
          )}
        </div>
      )}
      {lugares.isPending || (remitos.isPending && !lugares.isError) ? <LoadingState /> : null}
      {remitos.isError ? (
        <QueryProblem error={remitos.error} onRetry={() => void remitos.refetch()} />
      ) : null}
      {remitos.data?.items.length === 0 ? (
        <EmptyState
          title="No hay remitos para mostrar"
          description={
            mueve
              ? 'Cuando armes uno, aparece acá hasta que llegue a destino.'
              : 'Cuando despachen piezas, el remito aparece acá.'
          }
        />
      ) : null}
      {remitos.data === undefined || remitos.data.items.length === 0 ? null : (
        <ul className="remitos" aria-label="Remitos internos">
          {remitos.data.items.map((remito) => (
            <li key={remito.uuid}>
              <Link className="remitos__fila" to={rutaDeRemito(remito.uuid)}>
                <strong className="remitos__numero">{remito.etiqueta}</strong>
                {remito.numero === null ? null : (
                  <Chip tone={ESTADO_DE_REMITO[remito.estado].tono}>
                    {ESTADO_DE_REMITO[remito.estado].texto}
                  </Chip>
                )}
                <span className="remitos__camino">{`${remito.origen} → ${remito.destino}`}</span>
                <span className="remitos__dato">
                  {`${String(remito.piezas)} ${remito.piezas === 1 ? 'pieza' : 'piezas'} · ${cuando(remito.fecha)}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pagina} lastPage={remitos.data?.lastPage ?? 1} onChange={setPagina} />
    </Screen>
  )
}
