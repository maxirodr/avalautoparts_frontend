import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UserMenu } from '@/features/identidad/components/UserMenu'
import { baseLocal } from '@/shared/offline/base'
import { cambiarEnvio, encolar, enviosDe } from '@/shared/offline/cola'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { SinEnviarPage } from './SinEnviarPage'

const YO = perfilDePrueba.uuid
const recepcion = {
  id: 'r1',
  userId: YO,
  tipo: 'recepcion',
  titulo: 'Recepción de RP 99001',
  path: '/a',
}

beforeEach(async () => {
  await (await baseLocal()).clear('envios')
})

it('muestra lo que falta enviar de esta persona y lo manda cuando se lo piden', async () => {
  const llamadas = stubApi({ 'GET /identidad/me': ok({ uuid: YO }), 'POST /a': ok({}) })
  await encolar(recepcion)
  await encolar({ ...recepcion, id: 'ajeno', userId: 'otra', titulo: 'De otra persona' })
  renderWithProviders(<SinEnviarPage />, { perfil: perfilDePrueba })

  expect(await screen.findByText(recepcion.titulo)).toBeInTheDocument()
  expect(screen.getByText('No enviado')).toBeInTheDocument()
  expect(screen.queryByText('De otra persona')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Enviar ahora' }))

  expect(await screen.findByText('No queda nada sin enviar')).toBeInTheDocument()
  expect(llamadas.filter(({ clave }) => clave === 'POST /a')).toHaveLength(1)
  expect(await enviosDe('otra')).toHaveLength(1)
})

it('lo rechazado dice por qué, y solo se borra si la persona lo confirma', async () => {
  await encolar(recepcion)
  await cambiarEnvio('r1', { estado: 'requiere_atencion', error: 'El sector D-2 está completo.' })
  renderWithProviders(<SinEnviarPage />, { perfil: perfilDePrueba })

  expect(await screen.findByRole('alert')).toHaveTextContent('El sector D-2 está completo.')
  expect(screen.getByRole('link', { name: 'Corregir' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
  expect(await enviosDe(YO)).toHaveLength(1)
  const dialogo = screen.getByRole('dialog', { name: 'Descartar esta carga' })
  await userEvent.click(
    [...dialogo.querySelectorAll('button')].find((b) => b.textContent === 'Descartar') ?? dialogo,
  )
  await waitFor(async () => {
    expect(await enviosDe(YO)).toEqual([])
  })
})

it('al cerrar sesión con cargas sin enviar, avisa antes', async () => {
  const llamadas = stubApi({})
  await encolar(recepcion)
  renderWithProviders(<UserMenu />, { perfil: perfilDePrueba })

  await userEvent.click(screen.getByRole('button', { name: /Vendedora de Prueba/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

  expect(await screen.findByRole('dialog', { name: 'Hay cargas sin enviar' })).toBeInTheDocument()
  expect(llamadas.some(({ clave }) => clave.includes('logout'))).toBe(false)
})
