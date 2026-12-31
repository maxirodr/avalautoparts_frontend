import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { desarmador, ordenDePrueba, ordenEnCurso, trabajoDePrueba } from '../ordenesDePrueba'
import { TrabajoDelDiaPage } from './TrabajoDelDiaPage'

const DESARMADOR: Permission[] = ['ordenes.trabajar', 'ordenes.rechazar']
const posts = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => clave.startsWith('POST')).map(({ clave }) => clave)

function abrir(
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  permisos: Permission[] = DESARMADOR,
) {
  const llamadas = stubApi(respuestas)
  const vista = renderWithProviders(<TrabajoDelDiaPage />, {
    perfil: { ...perfilDePrueba, uuid: desarmador.uuid, permisos },
  })
  return { llamadas, ...vista }
}
const capot = () => screen.findByRole('listitem', { name: 'RP 99001 Capot' })

it('muestra cada orden con el RP, la ubicación, la prioridad y la condición de entrega a la vista', async () => {
  abrir({ 'GET /ordenes/trabajo-del-dia': ok(trabajoDePrueba) })
  const orden = within(await capot())
  expect(orden.getByText('RP 99001')).toBeInTheDocument()
  expect(orden.getByText('Parque Industrial · D-2')).toBeInTheDocument()
  expect(orden.getByText('Cliente esperando')).toBeInTheDocument()
  expect(orden.getByText('Se entrega: SIN LA TRABA')).toBeInTheDocument()
  expect(orden.getByText('«La quiere completa, con el aislante.»')).toBeInTheDocument()
  expect(
    orden.getByText(/Pidió Vendedora de Prueba · para Taller de Prueba · la retira en Centro/),
  ).toBeVisible()

  const resumen = within(screen.getByLabelText('Resumen del día'))
  expect(resumen.getAllByRole('definition').map(({ textContent }) => textContent)).toEqual([
    '2',
    '1',
    '3',
  ])
  // Las consultas que esperan respuesta van primero y abren su hilo.
  const consultas = within(screen.getByRole('region', { name: 'Consultas por responder' }))
  expect(consultas.getByRole('link')).toHaveAttribute('href', '/ordenes/consultas/consulta-1')
  expect(screen.getByRole('heading', { level: 1, name: 'Mi trabajo de hoy' })).toBeInTheDocument()
  expect(screen.getByText('Centro')).toBeInTheDocument()
})

it('«La hago» toma la orden y «Lista» la cierra, con el mensaje del servidor', async () => {
  let tomada = false
  const { llamadas } = abrir({
    'GET /ordenes/trabajo-del-dia': () =>
      ok(
        tomada
          ? {
              ...trabajoDePrueba,
              ordenes: [],
              en_curso: [ordenEnCurso, { ...ordenDePrueba, estado: 'en_desarme' }],
            }
          : trabajoDePrueba,
      )(),
    'POST /ordenes/orden-1/tomar': () => {
      tomada = true
      return ok(ordenDePrueba, 'La orden es tuya.')()
    },
    'POST /ordenes/orden-2/lista': ok(ordenEnCurso, 'Listo. Le avisamos al vendedor.'),
  })
  const porHacer = within(await screen.findByRole('region', { name: 'Para hacer' }))
  await userEvent.click(porHacer.getByRole('button', { name: 'La hago' }))
  expect(await screen.findByText('La orden es tuya.')).toBeInTheDocument()
  const haciendo = within(screen.getByRole('region', { name: 'Las que estoy haciendo' }))
  expect(await haciendo.findByRole('listitem', { name: 'RP 99001 Capot' })).toBeInTheDocument()

  const paragolpes = within(haciendo.getByRole('listitem', { name: 'RP 99002 Paragolpes trasero' }))
  await userEvent.click(paragolpes.getByRole('button', { name: 'Lista' }))
  expect(await screen.findByText('Listo. Le avisamos al vendedor.')).toBeInTheDocument()
  expect(posts(llamadas)).toEqual(['POST /ordenes/orden-1/tomar', 'POST /ordenes/orden-2/lista'])
})

it('lo que el servidor no deja tomar se dice con su motivo', async () => {
  const motivo = 'Otra persona ya tomó esa orden.'
  abrir({
    'GET /ordenes/trabajo-del-dia': ok(trabajoDePrueba),
    'POST /ordenes/orden-1/tomar': () =>
      jsonResponse(422, { message: motivo, errors: { regla: 'orden_ya_tomada' } }),
  })
  await userEvent.click(within(await capot()).getByRole('button', { name: 'La hago' }))
  expect(await screen.findByText(motivo)).toBeInTheDocument()
})

it('la orden dirigida a esa persona lo dice, y la demorada también', async () => {
  const dirigida = { ...ordenDePrueba, dirigida_a: desarmador, demorada: true }
  abrir({ 'GET /ordenes/trabajo-del-dia': ok({ ...trabajoDePrueba, ordenes: [dirigida] }) })
  const orden = within(await capot())
  expect(orden.getByText('Te la pidieron a vos')).toBeInTheDocument()
  expect(orden.getByText('Demorada')).toBeInTheDocument()
})

it('quien solo responde consultas no ve botones de órdenes; sin nada pendiente lo dice', async () => {
  const buscador = abrir({ 'GET /ordenes/trabajo-del-dia': ok(trabajoDePrueba) }, [
    'ordenes.responder_consulta',
  ])
  await capot()
  expect(screen.queryByRole('button', { name: 'La hago' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument()
  buscador.unmount()

  abrir({
    'GET /ordenes/trabajo-del-dia': ok({
      consultas: [],
      ordenes: [],
      en_curso: [],
      cliente_esperando: 0,
      terminadas_hoy: 0,
    }),
  })
  expect(await screen.findByText('No tenés nada pendiente')).toBeInTheDocument()
})

it('dice cuando carga, cuando falla y cuando el servidor no lo permite', async () => {
  const roto = abrir({
    'GET /ordenes/trabajo-del-dia': () => jsonResponse(500, { message: 'Se cayó.' }),
  })
  expect(screen.getByText('Cargando tu trabajo de hoy…')).toBeInTheDocument()
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  roto.unmount()
  abrir({ 'GET /ordenes/trabajo-del-dia': () => jsonResponse(403, { message: 'No.' }) })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
