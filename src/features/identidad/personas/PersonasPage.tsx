import { useState } from 'react'
import { Link } from 'react-router'
import { RUTA_AVISOS_POR_CORREO } from '@/features/avisos/rutasDeAvisos'
import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import { AdministradoresDeAreaDialog } from '../areas/AdministradoresDeAreaDialog'
import { QuienAdministraCadaAreaDialog } from '../areas/QuienAdministraCadaAreaDialog'
import { RUTA_PERMISOS } from '../session/navegacionDeSesion'
import { usePerfil } from '../session/PerfilContext'
import { AltaPersonaDialog } from './AltaPersonaDialog'
import { CON_ACCESO, FiltroDePersonas, TODAS } from './FiltroDePersonas'
import { PersonasTabla } from './PersonasTabla'
import { useOpcionesDePersonas, usePersonas } from './usePersonas'

type Ventana = 'alta' | 'administradores' | 'areas' | null

/** Usuarios (C.11): quién entra al sistema, con qué rol y en qué sucursal. */
export function PersonasPage() {
  const [filtros, setFiltros] = useState({ estado: CON_ACCESO, sucursal: '', page: 1 })
  const [texto, setTexto] = useState('')
  const [ventana, setVentana] = useState<Ventana>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const buscar = useDebounced(texto.trim())
  const estado = filtros.estado === TODAS ? '' : filtros.estado
  const personas = usePersonas({ ...filtros, estado, buscar })
  const opciones = useOpcionesDePersonas()
  const nombraAdministradores = useCan('identidad.delegar')
  // Quien solo consulta ve las áreas y quién las administra, sin nombrar a nadie.
  const veLasAreas = useCan('identidad.consultar')
  const veMatriz = useCan('identidad.roles')
  const configuraCorreo = useCanAny(['avisos.configurar', 'avisos.consultar'])
  // Quien solo consulta ve la lista entera, pero no da de alta a nadie.
  const daDeAlta = usePerfil()?.administra_personas === true

  if (personas.isPending) return <LoadingState label="Cargando las personas…" />
  if (personas.isError) {
    return <QueryProblem error={personas.error} onRetry={() => void personas.refetch()} />
  }
  const abrir = (cual: Ventana) => () => {
    setAviso(null)
    setVentana(cual)
  }
  const cerrar = () => {
    setVentana(null)
  }
  const terminar = (mensaje: string) => {
    setVentana(null)
    setAviso(mensaje)
  }
  const { items, page, lastPage } = personas.data

  return (
    <Screen
      title="Usuarios"
      lead="Quién entra al sistema, con qué rol y en qué sucursal · una misma persona puede tener más de un rol"
      foot="Acá se da el acceso al sistema: los legajos, los fichajes y los recibos siguen en el servicio externo que ya tienen. Además de lo que le da su rol, se le puede sumar o quitar un acceso puntual a una persona."
      actions={
        <>
          {veMatriz ? (
            <Link className="button-link" to={RUTA_PERMISOS}>
              Panel de permisos
            </Link>
          ) : null}
          {configuraCorreo ? (
            <Link className="button-link" to={RUTA_AVISOS_POR_CORREO}>
              Avisos por correo
            </Link>
          ) : null}
          {nombraAdministradores ? (
            <Button onClick={abrir('administradores')}>Nombrar un administrador de área</Button>
          ) : null}
          {!nombraAdministradores && veLasAreas ? (
            <Button onClick={abrir('areas')}>Quién administra cada área</Button>
          ) : null}
          {daDeAlta ? (
            <Button
              className="button--primary"
              disabled={opciones.data === undefined}
              onClick={abrir('alta')}
            >
              Dar de alta una persona
            </Button>
          ) : null}
        </>
      }
      side={
        <FiltroDePersonas
          estado={filtros.estado}
          sucursal={filtros.sucursal}
          onEstado={(valor) => {
            setFiltros({ ...filtros, estado: valor, page: 1 })
          }}
          onSucursal={(valor) => {
            setFiltros({ ...filtros, sucursal: valor, page: 1 })
          }}
        />
      }
    >
      <FormMessage tone="success" message={aviso} />
      <FormMessage message={opciones.error?.message} />
      <TextField
        label="Buscar por nombre, usuario o correo"
        type="search"
        value={texto}
        onChange={(event) => {
          setTexto(event.target.value)
          setFiltros({ ...filtros, page: 1 })
        }}
      />
      {items.length === 0 ? (
        <EmptyState title="No hay personas con esos filtros" />
      ) : (
        <PersonasTabla personas={items} />
      )}
      <Pagination
        page={page}
        lastPage={lastPage}
        onChange={(pagina) => {
          setFiltros({ ...filtros, page: pagina })
        }}
      />
      {ventana === 'alta' && opciones.data !== undefined ? (
        <AltaPersonaDialog opciones={opciones.data} onClose={cerrar} onDone={terminar} />
      ) : null}
      {ventana === 'administradores' ? (
        <AdministradoresDeAreaDialog onClose={cerrar} onDone={terminar} />
      ) : null}
      {ventana === 'areas' ? <QuienAdministraCadaAreaDialog onClose={cerrar} /> : null}
    </Screen>
  )
}
