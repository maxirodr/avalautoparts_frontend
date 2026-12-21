import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { RUTA_AVISOS } from '@/features/avisos/rutasDeAvisos'
import { Button } from '@/shared/ui/Button'
import { usePerfil } from '../session/PerfilContext'
import { RUTA_AUTORIZACIONES, RUTA_MI_CUENTA } from '../session/navegacionDeSesion'
import { useLogout } from '../session/useLogout'
import { CambiarSucursalDialog } from './CambiarSucursalDialog'
import './userMenu.css'

/** El menú de arriba a la derecha (C.0): Mi cuenta, Cambiar de sucursal, Cerrar sesión. */
export function UserMenu() {
  const perfil = usePerfil()
  const [abierto, setAbierto] = useState(false)
  const [cambiandoSucursal, setCambiandoSucursal] = useState(false)
  const salir = useLogout()
  const menuId = useId()
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return undefined
    const cerrarSiEsAfuera = (event: PointerEvent) => {
      if (event.target instanceof Node && contenedor.current?.contains(event.target) !== true) {
        setAbierto(false)
      }
    }
    const cerrarConEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('pointerdown', cerrarSiEsAfuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('pointerdown', cerrarSiEsAfuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [abierto])

  if (perfil === null) return null
  const cerrar = () => {
    setAbierto(false)
  }

  return (
    <div className="user-menu" ref={contenedor}>
      <Button
        className="user-menu__toggle"
        aria-expanded={abierto}
        aria-controls={menuId}
        onClick={() => {
          setAbierto((valor) => !valor)
        }}
      >
        {perfil.nombre}
        {perfil.sucursal === null ? null : ` · ${perfil.sucursal.nombre}`}
      </Button>
      {abierto ? (
        <div id={menuId} className="user-menu__panel">
          <div className="user-menu__who">
            <strong>{perfil.nombre}</strong>
            <span>{perfil.usuario}</span>
          </div>
          <Link className="user-menu__item" to={RUTA_MI_CUENTA} onClick={cerrar}>
            Mi cuenta
          </Link>
          <Link className="user-menu__item" to={RUTA_AVISOS} onClick={cerrar}>
            Avisos
          </Link>
          <Link className="user-menu__item" to={RUTA_AUTORIZACIONES} onClick={cerrar}>
            Autorizaciones
          </Link>
          <button
            type="button"
            className="user-menu__item"
            onClick={() => {
              cerrar()
              setCambiandoSucursal(true)
            }}
          >
            Cambiar de sucursal
          </button>
          <button
            type="button"
            className="user-menu__item user-menu__item--danger"
            disabled={salir.isPending}
            onClick={() => {
              salir.mutate()
            }}
          >
            {salir.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
          {salir.isError ? (
            <p className="user-menu__error" role="alert">
              {salir.error.message}
            </p>
          ) : null}
        </div>
      ) : null}
      {cambiandoSucursal ? (
        <CambiarSucursalDialog
          perfil={perfil}
          onClose={() => {
            setCambiandoSucursal(false)
          }}
        />
      ) : null}
    </div>
  )
}
