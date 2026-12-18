import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import { perfilSchema, sucursalSchema } from './perfilSchema'

const sinDatos = z.unknown()

export const fetchSucursales = () =>
  apiRequest('/identidad/sucursales', { schema: z.array(sucursalSchema) })

export const fetchPerfil = (signal?: AbortSignal) =>
  apiRequest('/identidad/me', { schema: perfilSchema, ...(signal === undefined ? {} : { signal }) })

export interface Credenciales {
  usuario: string
  password: string
  sucursal: string
}

export const login = (credenciales: Credenciales) =>
  apiRequest('/identidad/login', { method: 'POST', body: credenciales, schema: perfilSchema })

export const logout = () => apiRequest('/identidad/logout', { method: 'POST', schema: sinDatos })

export const cambiarSucursal = (sucursal: string) =>
  apiRequest('/identidad/sucursal', { method: 'PUT', body: { sucursal }, schema: perfilSchema })

export const pedirRecuperacion = (email: string) =>
  apiRequest('/identidad/contrasena/olvido', { method: 'POST', body: { email }, schema: sinDatos })

export interface Restablecimiento {
  email: string
  token: string
  password: string
  password_confirmation: string
}

export const restablecerContrasena = (datos: Restablecimiento) =>
  apiRequest('/identidad/contrasena/restablecer', { method: 'POST', body: datos, schema: sinDatos })

export interface CambioDeContrasena {
  actual: string
  password: string
  password_confirmation: string
}

export const cambiarContrasena = (datos: CambioDeContrasena) =>
  apiRequest('/identidad/mi-cuenta/contrasena', { method: 'PUT', body: datos, schema: sinDatos })

export const cerrarOtrasSesiones = (password: string) =>
  apiRequest('/identidad/mi-cuenta/cerrar-otras-sesiones', {
    method: 'POST',
    body: { password },
    schema: sinDatos,
  })
