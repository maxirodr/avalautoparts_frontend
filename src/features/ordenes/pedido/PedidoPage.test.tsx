import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import {
  capotParaPedir,
  consultaDePrueba,
  opcionesDePrueba,
  ordenDePrueba,
} from '../ordenesDePrueba'
import { PedidoPage } from './PedidoPage'

const VENDEDOR: Permission[] = ['ordenes.crear', 'ordenes.consultar', 'ordenes.ver_propias']
const pedida = (cambios = {}, message = 'Pedido enviado al predio.') => ({
  'POST /ordenes': () => jsonResponse(201, { data: { ...ordenDePrueba, ...cambios }, message }),
})

function abrir(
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
const mandado = (llamadas: readonly LlamadaApi[], clave: string) =>
  llamadas.find((llamada) => llamada.clave === clave)?.body
const enviar = () =>
  userEvent.click(screen.getByRole('button', { name: 'Enviar la orden al predio' }))

it('pide el desarme con la nota, la persona y «cliente esperando», y muestra cómo quedó', async () => {
  const { llamadas } = abrir(pedida({ dirigida_a: opcionesDePrueba.personas[0] }))
  const vehiculo = within(await screen.findByRole('region', { name: 'Vehículo' }))
  expect(vehiculo.getByText('RP 99001')).toBeInTheDocument()
  expect(vehiculo.getByText('Dónde está: Parque Industrial · D-2')).toBeInTheDocument()
  expect(screen.getByLabelText('Pieza que se pide')).toHaveValue('pieza-2')
  const sobre = within(screen.getByRole('group', { name: 'Sobre esta pieza' }))
  expect(sobre.getByText('Desarme de exterior')).toBeInTheDocument()
  expect(sobre.getByText('SIN LA TRABA')).toBeInTheDocument()
  expect(screen.getByLabelText('Marcas usadas')).toHaveTextContent('2 de 3 marcas usadas')
  expect(screen.getByText(/Pasar el límite pide la autorización de un superior/)).toBeVisible()
  expect(screen.getByLabelText('Sucursal donde la retira')).toHaveValue('suc-centro')

  await userEvent.type(screen.getByLabelText('Nota para el desarmador (opcional)'), 'Con aislante')
  await userEvent.type(
    screen.getByLabelText('Cliente que la espera (opcional)'),
    'Taller de Prueba',
  )
  await userEvent.selectOptions(
    screen.getByLabelText('Dirigirla a una persona (opcional)'),
    'Desarmador de Prueba',
  )
  await userEvent.click(screen.getByRole('checkbox', { name: 'Cliente esperando' }))
  await enviar()

  const hecho = within(await screen.findByRole('region', { name: 'Pedido cargado' }))
  expect(hecho.getByText('Pedido enviado al predio.')).toBeInTheDocument()
  expect(hecho.getByText('Pedida')).toBeInTheDocument()
  expect(hecho.getByText('Desarme de exterior · para Desarmador de Prueba')).toBeInTheDocument()
  expect(hecho.getByRole('link', { name: 'Ver mis órdenes' })).toHaveAttribute('href', '/ordenes')
  expect(mandado(llamadas, 'POST /ordenes')).toHaveProperty('uuid')
  expect(mandado(llamadas, 'POST /ordenes')).toMatchObject({
    pieza_uuid: 'pieza-2',
    cliente_esperando: true,
    nota: 'Con aislante',
    cliente_nombre: 'Taller de Prueba',
    sucursal_retiro_uuid: 'suc-centro',
    dirigida_a_uuid: 'usuario-desarmador',
    consulta_uuid: null,
    motivo_excepcion: null,
  })
  expect(llamadas[0]?.query.get('caso_uuid')).toBe('caso-1')
})

it('pasado el límite la orden sale normal y lo dice; el front no decide si lo pasó', async () => {
  abrir(pedida({ cliente_esperando: false }))
  await userEvent.click(await screen.findByRole('checkbox', { name: 'Cliente esperando' }))
  await userEvent.type(
    screen.getByLabelText('Motivo para quien autoriza (opcional)'),
    'Se vuelve hoy a su ciudad',
  )
  await enviar()
  expect(
    await screen.findByText(/Salió como normal: la marca «cliente esperando» espera/),
  ).toBeVisible()
})

it('la pieza con el trámite sin finalizar avisa antes y queda esperando la autorización', async () => {
  const mensaje =
    'Pedido cargado. Espera la autorización del supervisor porque el trámite no está finalizado.'
  const { llamadas } = abrir(
    pedida({ estado: 'esperando_autorizacion', esperando_autorizacion: true }, mensaje),
    '/ordenes/pedido?caso=caso-1&pieza=pieza-4&consulta=consulta-1',
  )
  const sobre = within(await screen.findByRole('group', { name: 'Sobre esta pieza' }))
  expect(sobre.getByText(/El trámite de esta pieza no está finalizado/)).toBeInTheDocument()
  expect(sobre.getByText(/la orden queda esperando el auto/)).toBeInTheDocument()
  expect(sobre.getByText(/Esta pieza está a confirmar/)).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Motivo para quien autoriza (opcional)'), 'Urge')
  await enviar()
  expect(await screen.findByText(mensaje)).toBeInTheDocument()
  expect(screen.getByText('Esperando autorización')).toBeInTheDocument()
  expect(mandado(llamadas, 'POST /ordenes')).toMatchObject({
    pieza_uuid: 'pieza-4',
    consulta_uuid: 'consulta-1',
    motivo_excepcion: 'Urge',
    cliente_esperando: false,
  })
})

it('el vehículo bloqueado muestra el motivo del servidor y no deja enviar', async () => {
  const bloqueo = 'El vehículo es un Caso Complicado: está bloqueado para desarmar.'
  abrir({ 'GET /ordenes/pedido/opciones': ok({ ...opcionesDePrueba, bloqueo }) })
  expect(await screen.findByRole('alert')).toHaveTextContent(bloqueo)
  expect(screen.getByRole('button', { name: 'Enviar la orden al predio' })).toBeDisabled()
})

it('la pieza que hoy no se puede pedir muestra el motivo del servidor y no deja enviar', async () => {
  const motivo = 'Esta pieza tiene un ajuste de stock esperando la aprobación de un superior.'
  const capot = { ...capotParaPedir, pedible: false, motivo_no_pedible: motivo }
  abrir(
    { 'GET /ordenes/pedido/opciones': ok({ ...opcionesDePrueba, piezas: [capot] }) },
    '/ordenes/pedido?caso=caso-1',
  )
  const enviarla = await screen.findByRole('button', { name: 'Enviar la orden al predio' })
  expect(enviarla).toBeEnabled()
  await userEvent.selectOptions(screen.getByLabelText('Pieza que se pide'), 'Capot')
  expect(screen.getByRole('alert')).toHaveTextContent(motivo)
  expect(enviarla).toBeDisabled()
})

it('sin pieza no sale, y el rechazo del servidor se dice con su motivo', async () => {
  const motivo = 'Esa pieza ya tiene una orden de desarme abierta.'
  const { llamadas } = abrir(
    {
      'POST /ordenes': () =>
        jsonResponse(422, { message: motivo, errors: { regla: 'orden_ya_pedida' } }),
    },
    '/ordenes/pedido?caso=caso-1',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Enviar la orden al predio' }))
  expect(await screen.findByText('Elegí la pieza.')).toBeInTheDocument()
  expect(mandado(llamadas, 'POST /ordenes')).toBeUndefined()
  await userEvent.selectOptions(screen.getByLabelText('Pieza que se pide'), 'Capot')
  await enviar()
  expect(await screen.findByText(motivo)).toBeInTheDocument()
})

it('desde la misma pantalla manda la consulta al buscador y abre el hilo', async () => {
  const { llamadas, router } = abrir({
    'POST /ordenes/consultas': () => jsonResponse(201, { data: consultaDePrueba, message: 'Ok' }),
  })
  await userEvent.click(await screen.findByRole('button', { name: 'Consultar al buscador' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Consultar al buscador' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Enviar la consulta' }))
  expect(await ventana.findByText('Escribí la consulta.')).toBeInTheDocument()
  await userEvent.type(ventana.getByLabelText('Tu consulta'), '¿Tiene la traba?')
  await userEvent.click(ventana.getByRole('button', { name: 'Enviar la consulta' }))
  expect(await screen.findByText('El hilo')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/ordenes/consultas/consulta-1')
  expect(mandado(llamadas, 'POST /ordenes/consultas')).toHaveProperty('uuid')
  expect(mandado(llamadas, 'POST /ordenes/consultas')).toMatchObject({
    caso_uuid: 'caso-1',
    pieza_catalogo_uuid: 'catalogo-2',
    pieza_uuid: 'pieza-2',
    texto: '¿Tiene la traba?',
  })
})

it('cada uno ve lo que su permiso le deja: quien solo consulta no envía órdenes, y al revés', async () => {
  const consulta = abrir({}, undefined, ['ordenes.consultar'])
  await screen.findByRole('button', { name: 'Consultar al buscador' })
  expect(screen.queryByRole('button', { name: 'Enviar la orden al predio' })).toBeNull()
  consulta.unmount()
  abrir({}, undefined, ['ordenes.crear'])
  await screen.findByRole('button', { name: 'Enviar la orden al predio' })
  expect(screen.queryByRole('button', { name: 'Consultar al buscador' })).not.toBeInTheDocument()
})

it('dice cuando falta elegir la pieza, cuando no hay piezas puestas, cuando falla y sin permiso', async () => {
  const sinCaso = abrir({}, '/ordenes/pedido')
  expect(screen.getByText('Elegí primero la pieza')).toBeInTheDocument()
  sinCaso.unmount()
  const vacio = abrir({ 'GET /ordenes/pedido/opciones': ok({ ...opcionesDePrueba, piezas: [] }) })
  expect(await screen.findByText(/no tiene piezas puestas para pedir/)).toBeInTheDocument()
  vacio.unmount()
  const roto = abrir({
    'GET /ordenes/pedido/opciones': () =>
      jsonResponse(422, { message: 'No encontramos ese vehículo.' }),
  })
  expect(await screen.findByText('No encontramos ese vehículo.')).toBeInTheDocument()
  roto.unmount()
  abrir({ 'GET /ordenes/pedido/opciones': () => jsonResponse(403, { message: 'No.' }) })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
