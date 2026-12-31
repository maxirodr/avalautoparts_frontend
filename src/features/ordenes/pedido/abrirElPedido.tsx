import type { Permission } from '@/app/permissions/permission'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { ordenDePrueba } from '../ordenesDePrueba'
import { opcionesDePrueba } from './pedidoDePrueba'
import { PedidoPage } from './PedidoPage'

/** Lo que comparten las pruebas de la pantalla del pedido. */
export const VENDEDOR: Permission[] = ['ordenes.crear', 'ordenes.consultar', 'ordenes.ver_propias']

export const pedida = (cambios = {}, message = 'Pedido enviado al predio.') => ({
  'POST /ordenes': () => jsonResponse(201, { data: { ...ordenDePrueba, ...cambios }, message }),
})

export function abrir(
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  entry = '/ordenes/pedido?caso=caso-1&pieza=pieza-2',
  permisos = VENDEDOR,
) {
  const llamadas = stubApi({ 'GET /ordenes/pedido/opciones': ok(opcionesDePrueba), ...respuestas })
  const vista = renderWithProviders(<PedidoPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/ordenes/pedido',
    entry,
    otherRoutes: { '/ordenes/consultas/:consulta': <p>El hilo</p> },
  })
  return { llamadas, ...vista }
}

export const mandado = (llamadas: readonly LlamadaApi[], clave: string) =>
  llamadas.find((llamada) => llamada.clave === clave)?.body

export const enviar = () =>
  userEvent.click(screen.getByRole('button', { name: 'Enviar la orden al predio' }))
