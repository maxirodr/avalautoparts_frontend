import { useState } from 'react'
import { MiCorreoDeAvisos } from '@/features/avisos/components/MiCorreoDeAvisos'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { CambiarContrasenaDialog } from '../components/CambiarContrasenaDialog'
import { CerrarOtrasSesionesDialog } from '../components/CerrarOtrasSesionesDialog'
import { usePerfil } from '../session/PerfilContext'
import { useCambiarSucursal } from '../session/useCambiarSucursal'
import './miCuenta.css'

type Ventana = 'contrasena' | 'otras-sesiones' | null

/** Lo que cada persona puede cambiar de su propio acceso (C.0). */
export function MiCuentaPage() {
  const perfil = usePerfil()
  const cambiarSucursal = useCambiarSucursal()
  const [ventana, setVentana] = useState<Ventana>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  if (perfil === null) return <LoadingState />
  const cerrarVentana = () => {
    setVentana(null)
  }
  const terminar = (mensaje: string) => {
    setVentana(null)
    setAviso(mensaje)
  }

  return (
    <section className="mi-cuenta" aria-labelledby="mi-cuenta-titulo">
      <header className="mi-cuenta__header">
        <h1 id="mi-cuenta-titulo">Mi cuenta</h1>
        <p>Lo que cada persona puede cambiar de su propio acceso</p>
      </header>
      <div className="mi-cuenta__grid">
        <div className="mi-cuenta__datos">
          <TextField label="Nombre en el sistema" value={perfil.nombre} readOnly />
          <TextField label="Usuario" value={perfil.usuario} readOnly />
          <SelectField
            label="Sucursal donde estoy trabajando"
            value={perfil.sucursal?.uuid ?? ''}
            disabled={cambiarSucursal.isPending}
            onChange={(event) => {
              setAviso(null)
              cambiarSucursal.mutate(event.target.value)
            }}
            options={perfil.sucursales.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
            {...(perfil.sucursal === null ? { placeholder: 'Elegí la sucursal' } : {})}
          />
          <FormMessage message={cambiarSucursal.error?.message} />
          <FormMessage tone="success" message={cambiarSucursal.data?.message ?? aviso} />
          <h2 className="mi-cuenta__subtitulo">Avisos</h2>
          <MiCorreoDeAvisos />
          <h2 className="mi-cuenta__subtitulo">Seguridad</h2>
          <div className="mi-cuenta__acciones">
            <Button
              onClick={() => {
                setVentana('contrasena')
              }}
            >
              Cambiar mi contraseña
            </Button>
            <Button
              onClick={() => {
                setVentana('otras-sesiones')
              }}
            >
              Cerrar sesión en otros equipos
            </Button>
          </div>
        </div>
        <div className="mi-cuenta__roles">
          <h2 className="mi-cuenta__subtitulo">Mis roles</h2>
          <ul className="chips" aria-label="Mis roles">
            {perfil.roles.map((rol) => (
              <li key={rol.uuid}>
                <Chip>{rol.nombre}</Chip>
              </li>
            ))}
          </ul>
          <p className="mi-cuenta__nota">
            Una misma persona puede tener más de un rol y ve la suma de lo que cada uno le habilita.
            Los roles los asigna el administrador; desde acá solo se consultan.
          </p>
          <p className="mi-cuenta__aviso">
            Al <strong>cerrar sesión</strong> queda cerrado en este equipo. Lo que estabas cargando
            a medias <strong>queda guardado como borrador</strong> y aparece al volver a entrar.
          </p>
        </div>
      </div>
      {ventana === 'contrasena' ? (
        <CambiarContrasenaDialog onClose={cerrarVentana} onDone={terminar} />
      ) : null}
      {ventana === 'otras-sesiones' ? (
        <CerrarOtrasSesionesDialog onClose={cerrarVentana} onDone={terminar} />
      ) : null}
    </section>
  )
}
