import { useState } from 'react'
import { Link } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { AdministradoresDeAreaDialog } from '../areas/AdministradoresDeAreaDialog'
import { RUTA_HORARIOS } from '../session/navegacionDeSesion'
import { useAreasQueAdministra } from './areaDelRol'
import { CombinarRolesDialog } from './CombinarRolesDialog'
import { CrearRolDialog } from './CrearRolDialog'
import { EditarRolDialog } from './EditarRolDialog'
import { MatrizGrid } from './MatrizGrid'
import type { RolDeMatriz } from './matrizApi'
import { alternar, cambiosParaGuardar, type Edicion } from './matrizEdicion'
import { useGuardarMatriz, useMatriz } from './useMatriz'
import './matriz.css'

type Ventana =
  | { tipo: 'crear' }
  | { tipo: 'combinar' }
  | { tipo: 'administradores' }
  | { tipo: 'editar'; rol: RolDeMatriz }
  | null

function pendientes(cantidad: number): string {
  return cantidad === 1
    ? '1 rol con cambios sin guardar'
    : `${cantidad} roles con cambios sin guardar`
}

/** El panel de permisos (C.11): roles × permisos, se tilda y se guarda. Lo decide el cliente. */
export function MatrizPage() {
  const matriz = useMatriz()
  const guardar = useGuardarMatriz()
  const nombraAdministradores = useCan('identidad.delegar')
  const defineHorarios = useCan('identidad.franjas')
  const [edicion, setEdicion] = useState<Edicion>({})
  const [ventana, setVentana] = useState<Ventana>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const porArea = matriz.data?.por_area === true
  const areas = useAreasQueAdministra(porArea)

  if (matriz.isPending) return <LoadingState label="Cargando los permisos…" />
  if (matriz.isError) {
    return <QueryProblem error={matriz.error} onRetry={() => void matriz.refetch()} />
  }

  const cambios = cambiosParaGuardar(matriz.data.roles, edicion)
  const puedeEditar = matriz.data.puede_editar
  const cerrarVentana = () => {
    setVentana(null)
  }
  const terminar = (mensaje: string) => {
    setVentana(null)
    setAviso(mensaje)
  }

  return (
    <section className="matriz" aria-labelledby="matriz-titulo">
      <header className="matriz__header">
        <h1 id="matriz-titulo">Panel de permisos</h1>
        <p className="matriz__bajada">
          {puedeEditar
            ? 'Cambiar un permiso es marcar o desmarcar un casillero.'
            : 'Ves qué puede hacer cada rol. Desde acá no podés cambiar nada.'}
        </p>
        <div className="matriz__estado">
          {matriz.data.es_administrador_general ? <Chip>Administrador general</Chip> : null}
          {cambios.length > 0 ? <span role="status">{pendientes(cambios.length)}</span> : null}
          {puedeEditar ? (
            <Button
              className="button--primary matriz__guardar"
              disabled={cambios.length === 0 || guardar.isPending}
              onClick={() => {
                setAviso(null)
                guardar.mutate(cambios, {
                  onSuccess: ({ message }) => {
                    setEdicion({})
                    setAviso(message ?? 'Se guardaron los cambios.')
                  },
                })
              }}
            >
              {guardar.isPending ? 'Guardando…' : 'Guardar los cambios'}
            </Button>
          ) : null}
        </div>
      </header>
      <FormMessage message={guardar.error?.message} />
      <FormMessage tone="success" message={aviso} />
      <MatrizGrid
        matriz={matriz.data}
        edicion={edicion}
        onToggle={(rol, clave) => {
          setAviso(null)
          setEdicion((actual) => alternar(rol, clave, actual))
        }}
        onEditarRol={(rol) => {
          setVentana({ tipo: 'editar', rol })
        }}
      />
      <div className="matriz__acciones">
        {puedeEditar ? (
          <>
            <Button
              onClick={() => {
                setVentana({ tipo: 'crear' })
              }}
            >
              Crear un rol nuevo
            </Button>
            <Button
              onClick={() => {
                setVentana({ tipo: 'combinar' })
              }}
            >
              Dividir o combinar roles
            </Button>
          </>
        ) : null}
        {nombraAdministradores ? (
          <Button
            onClick={() => {
              setVentana({ tipo: 'administradores' })
            }}
          >
            Nombrar un administrador de área
          </Button>
        ) : null}
        {defineHorarios ? (
          <Link className="button-link" to={RUTA_HORARIOS}>
            Horarios de acceso
          </Link>
        ) : null}
      </div>
      {puedeEditar ? (
        <p className="matriz__pie">
          {porArea
            ? 'Ves los roles y permisos de las áreas que administrás. Podés crear roles en ellas y tocar el nombre de uno para renombrarlo o desactivarlo. Los fijos y los que tenés vos no los podés cambiar: nadie se da permisos a sí mismo.'
            : 'Los roles se pueden dividir, combinar o crear de cero, incluido un colaborador externo con permisos recortados. Tocá el nombre de un rol para renombrarlo, desactivarlo o borrarlo.'}
        </p>
      ) : null}
      {ventana?.tipo === 'crear' ? (
        <CrearRolDialog areas={areas} onClose={cerrarVentana} onDone={terminar} />
      ) : null}
      {ventana?.tipo === 'combinar' ? (
        <CombinarRolesDialog
          roles={matriz.data.roles}
          areas={areas}
          onClose={cerrarVentana}
          onDone={terminar}
        />
      ) : null}
      {ventana?.tipo === 'administradores' ? (
        <AdministradoresDeAreaDialog onClose={cerrarVentana} onDone={terminar} />
      ) : null}
      {ventana?.tipo === 'editar' ? (
        <EditarRolDialog
          rol={ventana.rol}
          porArea={porArea}
          onClose={cerrarVentana}
          onDone={terminar}
        />
      ) : null}
    </section>
  )
}
