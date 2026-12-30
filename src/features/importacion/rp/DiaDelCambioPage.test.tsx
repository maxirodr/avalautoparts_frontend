import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { conGuardia, sinElPermiso, sistema } from '../importacionDePrueba'
import { DiaDelCambioPage } from './DiaDelCambioPage'

const numeracion = { mayor_cargado: 990010, siguiente: 900012 }
const montar = () => renderWithProviders(<DiaDelCambioPage />, { perfil: sistema })

it('muestra el mayor RP cargado y fija desde dónde sigue, preguntando antes', async () => {
  const llamadas = stubApi({
    'GET /importacion/rp': ok(numeracion),
    'PUT /importacion/rp': ok(
      { mayor_cargado: 990010, siguiente: 990100 },
      'Listo: el próximo caso nuevo recibe ese RP.',
    ),
  })
  montar()
  const resumen = within(await screen.findByLabelText('Numeración del RP'))
  expect(resumen.getByText('990010')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('El RP sigue desde'), '990100')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(llamadas.some(({ clave }) => clave === 'PUT /importacion/rp')).toBe(false)
  const pregunta = screen.getByRole('dialog', { name: 'Fijar desde dónde sigue el RP' })
  expect(pregunta).toHaveTextContent('RP 990100')
  await userEvent.click(within(pregunta).getByRole('button', { name: 'Sí, fijarlo' }))
  expect(await screen.findByText('Listo: el próximo caso nuevo recibe ese RP.')).toBeInTheDocument()
  expect(resumen.getByText('990100')).toBeInTheDocument()
  expect(llamadas.find(({ clave }) => clave === 'PUT /importacion/rp')?.body).toEqual({
    siguiente: 990100,
  })
})

it('un RP ya usado no se acepta: se ve el mensaje real del servidor', async () => {
  stubApi({
    'GET /importacion/rp': ok(numeracion),
    'PUT /importacion/rp': () =>
      jsonResponse(422, {
        message: 'El RP 990010 ya se usó: tiene que ser mayor que 990010.',
        errors: { regla: 'rp_ya_usado' },
      }),
  })
  montar()
  await userEvent.type(await screen.findByLabelText('El RP sigue desde'), '990010')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sí, fijarlo' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'El RP 990010 ya se usó: tiene que ser mayor que 990010.',
  )
})

it('lo que no es un número entero no se manda', async () => {
  const llamadas = stubApi({ 'GET /importacion/rp': ok(numeracion) })
  montar()
  await userEvent.type(await screen.findByLabelText('El RP sigue desde'), '12a')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText('El RP es un número entero.')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(llamadas.some(({ clave }) => clave.startsWith('PUT'))).toBe(false)
})

it('quien no tiene el permiso de importar no ve el día del cambio', () => {
  const llamadas = stubApi({})
  renderWithProviders(conGuardia(<DiaDelCambioPage />), { perfil: sinElPermiso })
  expect(screen.getByText('No tenés permiso para ver esto')).toBeInTheDocument()
  expect(llamadas).toEqual([])
})
