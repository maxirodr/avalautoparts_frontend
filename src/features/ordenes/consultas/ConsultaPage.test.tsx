import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { buscadora, consultaDePrueba, consultaRespondida } from '../ordenesDePrueba'
import { ConsultaPage } from './ConsultaPage'

const URL = '/ordenes/consultas/consulta-1'
const posts = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => clave.startsWith('POST'))

function abrir(
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  permisos: Permission[],
  quien = perfilDePrueba.uuid,
) {
  const llamadas = stubApi(respuestas)
  const vista = renderWithProviders(<ConsultaPage />, {
    perfil: { ...perfilDePrueba, uuid: quien, permisos },
    path: '/ordenes/consultas/:consulta',
    entry: URL,
    otherRoutes: { '/ordenes/pedido': <p>Pantalla del pedido</p> },
  })
  return { llamadas, ...vista }
}

it('muestra el hilo con la foto del buscador y cuánto tardó la respuesta', async () => {
  abrir({ [`GET ${URL}`]: ok(consultaRespondida) }, ['ordenes.consultar'])
  expect(await screen.findByRole('heading', { name: 'RP 99001 · Estéreo' })).toBeInTheDocument()
  expect(screen.getByText('Respondida · tardó 26 min')).toBeInTheDocument()
  const mensajes = within(screen.getByRole('list', { name: 'Mensajes' })).getAllByRole('listitem')
  expect(mensajes).toHaveLength(2)
  expect(
    within(mensajes[1] ?? document.body).getByText(/Buscador · Buscadora de Prueba/),
  ).toBeVisible()
  expect(screen.getByRole('img', { name: 'Foto que mandó Buscadora de Prueba' })).toHaveAttribute(
    'src',
    '/api/v1/archivos/foto-1/miniatura',
  )
  const vehiculo = within(screen.getByRole('complementary', { name: 'Vehículo consultado' }))
  expect(vehiculo.getByText('Volkswagen Amarok 2016')).toBeInTheDocument()
  expect(vehiculo.getByText('Parque Industrial · D-2')).toBeInTheDocument()
})

it('el vendedor repregunta, y con la respuesta a la vista pide el desarme de esa pieza', async () => {
  const { llamadas, router } = abrir(
    {
      [`GET ${URL}`]: ok(consultaRespondida),
      [`POST ${URL}/mensajes`]: () =>
        jsonResponse(201, { data: consultaRespondida, message: 'Mensaje enviado.' }),
    },
    ['ordenes.consultar', 'ordenes.crear'],
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Enviar' }))
  expect(await screen.findByText('Escribí algo o mandá una foto.')).toBeInTheDocument()
  expect(posts(llamadas)).toEqual([])
  await userEvent.type(screen.getByLabelText('Tu mensaje'), '¿Tiene el frente desmontable?')
  await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))
  expect(await screen.findByText('Mensaje enviado.')).toBeInTheDocument()
  expect(posts(llamadas).map(({ body }) => body)).toEqual([
    { texto: '¿Tiene el frente desmontable?' },
  ])

  await userEvent.click(screen.getByRole('link', { name: 'Pedir la orden de desarme' }))
  expect(await screen.findByText('Pantalla del pedido')).toBeInTheDocument()
  expect(router.state.location.search).toBe('?caso=caso-1&pieza=pieza-1&consulta=consulta-1')
})

it('el vendedor la da por cerrada, y cerrada ya no se escribe', async () => {
  const cerrada = {
    ...consultaRespondida,
    estado: 'cerrada',
    estado_etiqueta: 'Cerrada',
    cerrada_at: '2026-12-30T10:00:00-03:00',
  }
  const { llamadas } = abrir(
    {
      [`GET ${URL}`]: ok(consultaRespondida),
      [`POST ${URL}/cerrar`]: ok(cerrada, 'Consulta cerrada.'),
    },
    ['ordenes.consultar', 'ordenes.crear'],
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Dar por cerrada' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Dar la consulta por cerrada' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Dar por cerrada' }))
  expect(await screen.findByText('Consulta cerrada.')).toBeInTheDocument()
  expect(posts(llamadas).map(({ clave }) => clave)).toEqual([`POST ${URL}/cerrar`])
  expect(screen.getByText('Cerrada · tardó 26 min')).toBeInTheDocument()
  expect(screen.queryByLabelText('Tu mensaje')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Dar por cerrada' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Pedir la orden de desarme' })).not.toBeInTheDocument()
})

it('el buscador responde con foto y confirma la pieza sugerida desde ahí', async () => {
  const { llamadas } = abrir(
    {
      [`GET ${URL}`]: ok(consultaDePrueba),
      [`POST ${URL}/mensajes`]: () =>
        jsonResponse(201, { data: consultaRespondida, message: 'Respuesta enviada al vendedor.' }),
      [`POST ${URL}/confirmar-pieza`]: ok(
        { ...consultaDePrueba, pieza: { ...consultaDePrueba.pieza, a_confirmar: false } },
        'Pieza confirmada en el stock.',
      ),
    },
    ['ordenes.responder_consulta', 'stock.confirmar_pieza'],
    buscadora.uuid,
  )
  expect(await screen.findByText('Pieza a confirmar')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar que la pieza está' }))
  expect(await screen.findByText('Pieza confirmada en el stock.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Confirmar que la pieza está' })).toBeNull()

  await userEvent.type(screen.getByLabelText('Tu respuesta'), 'Está y funciona.')
  const foto = new File(['x'], 'estereo.jpg', { type: 'image/jpeg' })
  await userEvent.upload(screen.getByLabelText('Sacar una foto'), foto)
  expect(screen.getByText('Va con la foto estereo.jpg.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Responder' }))
  expect(await screen.findByText('Respuesta enviada al vendedor.')).toBeInTheDocument()
  expect(posts(llamadas).map(({ clave, body }) => [clave, body])).toEqual([
    [`POST ${URL}/confirmar-pieza`, null],
    [`POST ${URL}/mensajes`, { texto: 'Está y funciona.', foto: 'estereo.jpg' }],
  ])
  // Cerrarla y pedir el desarme son del vendedor que la hizo.
  expect(screen.queryByRole('button', { name: 'Dar por cerrada' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Pedir la orden de desarme' })).not.toBeInTheDocument()
})

it('quien solo mira lee el hilo sin escribir ni cerrar', async () => {
  abrir({ [`GET ${URL}`]: ok(consultaRespondida) }, ['ordenes.ver_todas'], 'supervisora')
  await screen.findByRole('list', { name: 'Mensajes' })
  expect(screen.queryByRole('button', { name: /Enviar|Responder/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Dar por cerrada' })).not.toBeInTheDocument()
})

it('lo que el servidor no deja se dice con su motivo', async () => {
  const motivo = 'Esa consulta ya está cerrada.'
  abrir(
    {
      [`GET ${URL}`]: ok(consultaDePrueba),
      [`POST ${URL}/mensajes`]: () =>
        jsonResponse(422, { message: motivo, errors: { regla: 'consulta_cerrada' } }),
    },
    ['ordenes.responder_consulta'],
    buscadora.uuid,
  )
  await userEvent.type(await screen.findByLabelText('Tu respuesta'), 'Llegué tarde')
  await userEvent.click(screen.getByRole('button', { name: 'Responder' }))
  expect(await screen.findByText(motivo)).toBeInTheDocument()
})

it('dice cuando carga, cuando no existe o no le toca, cuando falla y cuando no tiene permiso', async () => {
  const sin = abrir({}, ['ordenes.consultar'])
  expect(screen.getByText('Cargando la consulta…')).toBeInTheDocument()
  expect(await screen.findByText('No lo encontramos')).toBeInTheDocument()
  sin.unmount()

  const roto = abrir({ [`GET ${URL}`]: () => jsonResponse(500, { message: 'Se cayó.' }) }, [])
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  roto.unmount()

  abrir({ [`GET ${URL}`]: () => jsonResponse(403, { message: 'No.' }) }, [])
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
