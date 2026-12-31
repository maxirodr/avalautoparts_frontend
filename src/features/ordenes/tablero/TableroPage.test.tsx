import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import {
  desarmador,
  ordenDePrueba,
  ordenEnCurso,
  ordenEsperandoElAuto,
  ordenRechazada,
} from '../ordenesDePrueba'
import { TableroPage } from './TableroPage'

const lista = {
  ...ordenEnCurso,
  uuid: 'orden-4',
  estado: 'lista',
  estado_etiqueta: 'Lista',
  abierta: false,
  llego_a_sucursal_at: '2026-12-30T12:00:00-03:00',
}
const base = {
  'GET /ordenes': ({ query }: LlamadaApi) =>
    pagina(
      query.get('estado') === 'cerradas'
        ? [ordenRechazada, lista]
        : query.get('demoradas') === '1'
          ? [{ ...ordenDePrueba, demorada: true }]
          : [ordenDePrueba, ordenEnCurso],
    )(),
  'GET /ordenes/personas-que-desarman': ok([desarmador]),
}
const abrir = (
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  ...permisos: Permission[]
) => {
  const llamadas = stubApi(respuestas)
  renderWithProviders(<TableroPage />, { perfil: { ...perfilDePrueba, permisos } })
  return llamadas
}
const fila = (nombre: RegExp) => within(screen.getByRole('row', { name: nombre }))

it('el vendedor ve las suyas con el estado, quién la tiene y hace cuánto está cada una', async () => {
  abrir(base, 'ordenes.ver_propias')
  await screen.findByRole('table', { name: 'Órdenes' })
  expect(screen.getByText('Las órdenes que pediste, con hace cuánto está cada una.')).toBeVisible()
  const capot = fila(/RP 99001/)
  expect(capot.getByText('Capot')).toBeInTheDocument()
  expect(capot.getByText('Desarme de exterior')).toBeInTheDocument()
  expect(capot.getByText('Pedida')).toBeInTheDocument()
  expect(capot.getByText('Cliente esperando')).toBeInTheDocument()
  expect(capot.getByText('Sin tomar')).toBeInTheDocument()
  expect(capot.getByText(/^\d+ (min|h|d)$/)).toBeInTheDocument()
  expect(fila(/RP 99002/).getByText('Desarmador de Prueba')).toBeInTheDocument()
  // Las de todos y reasignar son de supervisión.
  expect(screen.queryByRole('columnheader', { name: 'La pidió' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Reasignar/ })).not.toBeInTheDocument()
})

it('las demoradas y las cerradas se piden al servidor; el rechazo muestra motivo y ajuste de stock', async () => {
  const llamadas = abrir(base, 'ordenes.ver_propias')
  await screen.findByRole('table', { name: 'Órdenes' })
  await userEvent.click(screen.getByRole('tab', { name: 'Demoradas' }))
  expect(await screen.findByText('Demorada')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Listas y rechazadas' }))
  const rechazada = within(await screen.findByRole('row', { name: /Rechazada/ }))
  expect(
    rechazada.getByText('La pieza estaba rota: «Está doblado en el lomo.»'),
  ).toBeInTheDocument()
  expect(rechazada.getByText('Corrige el stock · espera aprobación')).toBeInTheDocument()
  expect(fila(/Lista/).getByText('Llegó a Centro')).toBeInTheDocument()
  expect(
    llamadas.filter(({ clave }) => clave === 'GET /ordenes').map(({ query }) => `${query}`),
  ).toEqual([
    'estado=abiertas&page=1',
    'estado=abiertas&demoradas=1&page=1',
    'estado=cerradas&page=1',
  ])
})

it('las palabras de cada estado son las del servidor, y la que espera dice qué espera', async () => {
  const esperaAutorizacion = {
    ...ordenDePrueba,
    uuid: 'orden-6',
    estado: 'esperando_autorizacion',
    estado_etiqueta: 'Frenada hasta que autoricen',
    esperando_autorizacion: true,
    vehiculo: { ...ordenDePrueba.vehiculo, rp: 99006 },
    autorizaciones_pendientes: [
      { tipo: 'desarme_tramite_sin_finalizar', accion: 'Desarmar sin el trámite', uuid: 'aut-6' },
    ],
  }
  abrir(
    { 'GET /ordenes': pagina([esperaAutorizacion, ordenEsperandoElAuto]) },
    'ordenes.ver_propias',
  )
  await screen.findByRole('table', { name: 'Órdenes' })
  const frenada = fila(/RP 99006/)
  expect(frenada.getByText('Frenada hasta que autoricen')).toBeInTheDocument()
  expect(frenada.getByText('Espera autorización: Desarmar sin el trámite')).toBeInTheDocument()
  const esperaElAuto = fila(/Esperando el auto/)
  expect(
    esperaElAuto.getByText(/^Pedido a las grúas: Tomado · lo lleva Gruero de Prueba · hace /),
  ).toBeInTheDocument()
  expect(esperaElAuto.getByRole('link', { name: 'Capot' })).toHaveAttribute(
    'href',
    '/ordenes/ver/orden-5',
  )
})

it('el supervisor ve las de todos y reasigna una orden a otra persona o al equipo', async () => {
  const llamadas = abrir(
    {
      ...base,
      'POST /ordenes/orden-1/reasignar': ok(
        ordenDePrueba,
        'Orden reasignada. Le avisamos a quien la recibe.',
      ),
      'POST /ordenes/orden-2/reasignar': ok(ordenEnCurso, 'La orden volvió al equipo.'),
    },
    'ordenes.ver_todas',
    'ordenes.reasignar',
  )
  await screen.findByRole('table', { name: 'Órdenes' })
  expect(screen.getByText('Todas las órdenes, con hace cuánto está cada una.')).toBeInTheDocument()
  expect(fila(/RP 99001/).getByText('Vendedora de Prueba')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Reasignar Capot' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Reasignar la orden' }))
  await userEvent.selectOptions(
    ventana.getByLabelText('A quién se la pasás'),
    await ventana.findByRole('option', { name: 'Desarmador de Prueba' }),
  )
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText('Orden reasignada. Le avisamos a quien la recibe.')).toBeVisible()

  await userEvent.click(screen.getByRole('button', { name: 'Reasignar Paragolpes trasero' }))
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText('La orden volvió al equipo.')).toBeInTheDocument()
  expect(
    llamadas
      .filter(({ clave }) => clave.startsWith('POST'))
      .map(({ clave, body }) => [clave, body]),
  ).toEqual([
    ['POST /ordenes/orden-1/reasignar', { persona_uuid: 'usuario-desarmador' }],
    ['POST /ordenes/orden-2/reasignar', { persona_uuid: null }],
  ])
})

it('lo que el servidor no deja reasignar se dice con su motivo', async () => {
  const motivo = 'Esa persona no toma órdenes de desarme.'
  abrir(
    {
      ...base,
      'POST /ordenes/orden-1/reasignar': () =>
        jsonResponse(422, { message: motivo, errors: { regla: 'persona_no_desarma' } }),
    },
    'ordenes.ver_todas',
    'ordenes.reasignar',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Reasignar Capot' }))
  const ventana = within(screen.getByRole('dialog'))
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByText(motivo)).toBeInTheDocument()
})

it('dice cuando no hay órdenes, cuando falla y cuando el servidor no lo permite', async () => {
  stubApi({ 'GET /ordenes': pagina([]) })
  const perfil = { ...perfilDePrueba, permisos: ['ordenes.ver_propias' as const] }
  const vacio = renderWithProviders(<TableroPage />, { perfil })
  expect(await screen.findByText('No hay órdenes abiertas')).toBeInTheDocument()
  vacio.unmount()
  stubApi({ 'GET /ordenes': () => jsonResponse(500, { message: 'Se cayó.' }) })
  const roto = renderWithProviders(<TableroPage />, { perfil })
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  roto.unmount()
  stubApi({ 'GET /ordenes': () => jsonResponse(403, { message: 'No.' }) })
  renderWithProviders(<TableroPage />, { perfil })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
