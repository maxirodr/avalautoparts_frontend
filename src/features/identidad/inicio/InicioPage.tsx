import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RUTA_MI_CUENTA } from '../session/navegacionDeSesion'
import { usePerfil } from '../session/PerfilContext'
import { destinoDe } from './destinosDeInicio'
import { inicioQueryOptions, type Inicio } from './inicioApi'
import './inicio.css'

const fechaDeHoy = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** «Martes 6 de octubre». */
function diaDeHoy(): string {
  const hoy = fechaDeHoy.format(new Date()).replace(',', '')
  return hoy.charAt(0).toUpperCase() + hoy.slice(1)
}

function Numero({ numero }: { numero: Inicio['numeros'][number] }) {
  const destino = destinoDe(numero.acceso ?? numero.clave)
  const contenido = (
    <>
      <span className="inicio__nombre">{numero.nombre}</span>{' '}
      <strong className="inicio__valor">{numero.valor}</strong>
    </>
  )
  return destino === null ? (
    <div className="inicio__tarjeta">{contenido}</div>
  ) : (
    <Link className="inicio__tarjeta" to={destino}>
      {contenido}
    </Link>
  )
}

/** El inicio de cada persona (C.0): sus números y sus accesos, según lo que tiene habilitado. */
export function InicioPage() {
  const perfil = usePerfil()
  const inicio = useQuery(inicioQueryOptions)

  if (inicio.isPending) return <LoadingState label="Cargando tu inicio…" />
  if (inicio.isError) {
    return <QueryProblem error={inicio.error} onRetry={() => void inicio.refetch()} />
  }
  const { numeros } = inicio.data
  const accesos = inicio.data.accesos.flatMap(({ clave, nombre }) => {
    const destino = destinoDe(clave)
    return destino === null ? [] : [{ clave, nombre, destino }]
  })
  const hoy = diaDeHoy()
  const sucursal = perfil?.sucursal?.nombre

  return (
    <Screen title="Mi día" lead={sucursal === undefined ? hoy : `${hoy} · ${sucursal}`}>
      {numeros.length === 0 ? null : (
        <div className="inicio__grilla">
          {numeros.map((numero) => (
            <Numero key={numero.clave} numero={numero} />
          ))}
        </div>
      )}
      {accesos.length === 0 ? null : (
        <nav className="inicio__accesos" aria-label="Lo que hago todo el día">
          <p className="inicio__titulo">Lo que hago todo el día</p>
          <div className="inicio__grilla">
            {accesos.map(({ clave, nombre, destino }) => (
              <Link key={clave} className="inicio__tarjeta inicio__acceso" to={destino}>
                {nombre}
              </Link>
            ))}
          </div>
        </nav>
      )}
      {numeros.length === 0 && accesos.length === 0 ? (
        <EmptyState
          title="Todavía no hay nada para mostrarte acá"
          description="Lo que te toca saber te llega por los avisos, en la campana de arriba."
          action={<Link to={RUTA_MI_CUENTA}>Ir a Mi cuenta</Link>}
        />
      ) : null}
    </Screen>
  )
}
