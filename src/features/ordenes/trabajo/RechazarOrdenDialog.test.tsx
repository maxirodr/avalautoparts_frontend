import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { desarmador, ordenRechazada, trabajoDePrueba } from '../ordenesDePrueba'
import { TrabajoDelDiaPage } from './TrabajoDelDiaPage'

const RECHAZAR = 'POST /ordenes/orden-1/rechazar'

async function abrirElRechazo(respuestas: Record<string, (llamada: LlamadaApi) => Response>) {
  const llamadas = stubApi({ 'GET /ordenes/trabajo-del-dia': ok(trabajoDePrueba), ...respuestas })
  renderWithProviders(<TrabajoDelDiaPage />, {
    perfil: {
      ...perfilDePrueba,
      uuid: desarmador.uuid,
      permisos: ['ordenes.trabajar', 'ordenes.rechazar'],
    },
  })
  const orden = within(await screen.findByRole('listitem', { name: 'RP 99001 Capot' }))
  await userEvent.click(orden.getByRole('button', { name: 'Rechazar' }))
  return { llamadas, ventana: within(screen.getByRole('dialog', { name: 'Rechazar la orden' })) }
}
const mandados = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => clave === RECHAZAR).map(({ body }) => body)
const rechazar = () => userEvent.click(screen.getByRole('button', { name: 'Rechazar la orden' }))

it('no se rechaza sin motivo; con motivo y foto sale, y dice en qué quedó el ajuste del stock', async () => {
  const { llamadas, ventana } = await abrirElRechazo({
    [RECHAZAR]: ok(ordenRechazada, 'Orden rechazada. Le avisamos al vendedor.'),
  })
  expect(
    ventana.getByText(/RP 99001 · Capot · Parque Industrial · D-2 · pedida hace/),
  ).toBeVisible()
  await rechazar()
  expect(await ventana.findByText('Elegí el motivo del rechazo.')).toBeInTheDocument()
  expect(mandados(llamadas)).toEqual([])

  await userEvent.click(ventana.getByRole('radio', { name: 'La pieza estaba rota' }))
  await userEvent.type(ventana.getByLabelText('Comentario'), 'Está doblado en el lomo.')
  const foto = new File(['x'], 'capot.jpg', { type: 'image/jpeg' })
  await userEvent.upload(ventana.getByLabelText('Agregar una foto'), foto)
  await rechazar()

  expect(
    await screen.findByText(
      'Orden rechazada. Le avisamos al vendedor. Corrige el stock · espera aprobación',
    ),
  ).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(mandados(llamadas)).toEqual([
    { motivo: 'rota', comentario: 'Está doblado en el lomo.', foto: 'capot.jpg' },
  ])
})

it('«otro motivo» pide el comentario; los demás no', async () => {
  const { llamadas, ventana } = await abrirElRechazo({
    [RECHAZAR]: ok(
      { ...ordenRechazada, rechazo: null },
      'Orden rechazada. Le avisamos al vendedor.',
    ),
  })
  await userEvent.click(ventana.getByRole('radio', { name: 'Otro motivo' }))
  await rechazar()
  expect(await ventana.findByText('Contá el motivo del rechazo.')).toBeInTheDocument()
  expect(mandados(llamadas)).toEqual([])
  await userEvent.click(ventana.getByRole('radio', { name: 'No era la pieza pedida' }))
  await rechazar()
  expect(await screen.findByText('Orden rechazada. Le avisamos al vendedor.')).toBeInTheDocument()
  expect(mandados(llamadas)).toEqual([{ motivo: 'no_era' }])
})

it('lo que el servidor no deja rechazar se dice con su motivo, y se puede volver sin rechazar', async () => {
  const motivo = 'Para rechazarla, primero tomala.'
  const { ventana } = await abrirElRechazo({
    [RECHAZAR]: () => jsonResponse(422, { message: motivo, errors: { regla: 'orden_sin_tomar' } }),
  })
  await userEvent.click(ventana.getByRole('radio', { name: 'No está en el vehículo' }))
  await rechazar()
  expect(await ventana.findByText(motivo)).toBeInTheDocument()
  await userEvent.click(ventana.getByRole('button', { name: 'Volver' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('listitem', { name: 'RP 99001 Capot' })).toBeInTheDocument()
})
