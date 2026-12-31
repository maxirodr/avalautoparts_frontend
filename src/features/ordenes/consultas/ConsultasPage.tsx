import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Chip } from '@/shared/ui/Chip'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { Tabs, type Tab } from '@/shared/ui/Tabs'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import {
  CLAVE_CONSULTAS,
  fetchConsultas,
  type Consulta,
  type EstadoDeConsulta,
} from '../api/consultasApi'
import { rutaDeConsulta } from '../rutasDeOrdenes'
import {
  dondeEsta,
  ESTADO_DE_LA_CONSULTA,
  haceCuanto,
  nombreDeLaPieza,
  nombreDelVehiculo,
} from '../textos'
import '../ordenes.css'

type Cuales = EstadoDeConsulta | 'todas'

const SOLAPAS: readonly Tab<Cuales>[] = [
  { value: 'abierta', label: 'Esperando respuesta' },
  { value: 'respondida', label: 'Respondidas' },
  { value: 'cerrada', label: 'Cerradas' },
  { value: 'todas', label: 'Todas' },
]

/** Las consultas al buscador: las que hizo cada vendedor, las que le llegan a cada buscador, o todas. */
export function ConsultasPage() {
  const [cuales, setCuales] = useState<Cuales>('abierta')
  const [pagina, setPagina] = useState(1)
  const consultas = useQuery({
    queryKey: [...CLAVE_CONSULTAS, 'lista', cuales, pagina],
    queryFn: () => fetchConsultas(cuales === 'todas' ? null : cuales, pagina),
    placeholderData: keepPreviousData,
  })

  return (
    <Screen
      title="Consultas al buscador"
      lead="El ida y vuelta con el predio por una pieza, registrado: quién preguntó, quién respondió y cuánto tardó."
    >
      <Tabs
        label="Qué consultas ver"
        tabs={SOLAPAS}
        value={cuales}
        onChange={(valor) => {
          setCuales(valor)
          setPagina(1)
        }}
      >
        {consultas.isPending ? <LoadingState /> : null}
        {consultas.isError ? (
          <QueryProblem error={consultas.error} onRetry={() => void consultas.refetch()} />
        ) : null}
        {consultas.data?.items.length === 0 ? (
          <EmptyState
            title="No hay consultas acá"
            description="La consulta se manda desde la pieza, en la consulta de stock."
          />
        ) : null}
        {consultas.data === undefined || consultas.data.items.length === 0 ? null : (
          <ul className="ordenes-lista" aria-label="Consultas">
            {consultas.data.items.map((consulta) => (
              <ConsultaEnLista key={consulta.uuid} consulta={consulta} />
            ))}
          </ul>
        )}
        <Pagination page={pagina} lastPage={consultas.data?.lastPage ?? 1} onChange={setPagina} />
      </Tabs>
    </Screen>
  )
}

function ConsultaEnLista({ consulta }: { consulta: Consulta }) {
  const { vehiculo } = consulta
  const estado = ESTADO_DE_LA_CONSULTA[consulta.estado]
  const pieza = nombreDeLaPieza(consulta.pieza)
  return (
    <li aria-label={pieza}>
      <Link className="ordenes-tarjeta ordenes-tarjeta--enlace" to={rutaDeConsulta(consulta.uuid)}>
        <span className="ordenes-tarjeta__titulo">
          {vehiculo === null || vehiculo.rp === null ? null : (
            <strong className="ordenes-rp ordenes-rp--chico">RP {vehiculo.rp}</strong>
          )}
          <strong>{pieza}</strong>
          <Chip tone={estado.tono}>{estado.texto}</Chip>
        </span>
        {vehiculo === null ? null : (
          <span className="ordenes-donde">
            {nombreDelVehiculo(vehiculo)} · {dondeEsta(vehiculo, consulta.ubicacion)}
          </span>
        )}
        {consulta.pregunta === null ? null : <span>«{consulta.pregunta}»</span>}
        <span className="ordenes-donde">
          {[
            consulta.vendedor === null ? null : `Preguntó ${consulta.vendedor.nombre}`,
            `hace ${haceCuanto(consulta.creada_at)}`,
            consulta.minutos_de_respuesta === null
              ? null
              : `respondida en ${consulta.minutos_de_respuesta} min`,
          ]
            .filter((parte) => parte !== null)
            .join(' · ')}
        </span>
      </Link>
    </li>
  )
}
