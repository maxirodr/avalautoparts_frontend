import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { fichaDePrueba } from '../mostrador/stockDePrueba'
import { PiezaPage } from '../pages/PiezaPage'

const REGISTRADO = 'Quedó registrado en el control de faltantes.'
const registrado = () =>
  jsonResponse(201, {
    data: {
      uuid: 'f-1',
      estado: 'abierto',
      el_sistema_decia: 'Centro · Estante 7',
      con_foto: true,
    },
    message: REGISTRADO,
  })

function abrirLaFicha(
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  ...permisos: Permission[]
) {
  const llamadas = stubApi({ 'GET /stock/piezas/pieza-1': ok(fichaDePrueba), ...respuestas })
  renderWithProviders(<PiezaPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/stock/piezas/:pieza',
    entry: '/stock/piezas/pieza-1',
  })
  return llamadas
}
const registrar = () =>
  userEvent.click(screen.getByRole('button', { name: 'Registrar el faltante' }))

it('registra desde la ficha que la pieza no está, con el motivo y la foto', async () => {
  const llamadas = abrirLaFicha({ 'POST /stock/faltantes': registrado }, 'stock.registrar_faltante')
  await userEvent.click(await screen.findByRole('button', { name: 'Registrar un faltante' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Registrar un faltante' }))
  await registrar()
  expect(await ventana.findByText('Contá qué pasó: dónde la buscaste y no estaba.')).toBeVisible()
  await userEvent.type(ventana.getByLabelText('Qué pasó'), 'No está en el estante')
  const foto = new File(['x'], 'estante-vacio.jpg', { type: 'image/jpeg' })
  await userEvent.upload(ventana.getByLabelText('Sacar una foto (opcional)'), foto)
  expect(ventana.getByText('Va con la foto estante-vacio.jpg.')).toBeInTheDocument()
  await registrar()

  expect(await screen.findByText(REGISTRADO)).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  const [mandado] = llamadas.filter(({ clave }) => clave === 'POST /stock/faltantes')
  expect(mandado?.body).toMatchObject({
    pieza: 'pieza-1',
    motivo: 'No está en el estante',
    foto: 'estante-vacio.jpg',
  })
})

it('la foto es opcional, y lo que el servidor no deja se dice con su motivo', async () => {
  const motivo = 'Esa pieza ya no está en el stock.'
  const llamadas = abrirLaFicha(
    {
      'POST /stock/faltantes': () =>
        jsonResponse(422, { message: motivo, errors: { regla: 'pieza_fuera_del_stock' } }),
    },
    'stock.registrar_faltante',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Registrar un faltante' }))
  await userEvent.type(screen.getByLabelText('Qué pasó'), 'La busqué y no está')
  await registrar()
  expect(await screen.findByText(motivo)).toBeInTheDocument()
  const [mandado] = llamadas.filter(({ clave }) => clave === 'POST /stock/faltantes')
  expect(mandado?.body).not.toHaveProperty('foto')
})

it('quien no registra faltantes no tiene el botón en la ficha', async () => {
  abrirLaFicha({}, 'stock.consultar')
  await screen.findByRole('region', { name: 'Datos de la pieza' })
  expect(screen.queryByRole('button', { name: 'Registrar un faltante' })).not.toBeInTheDocument()
})
