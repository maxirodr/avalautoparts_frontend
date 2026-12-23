import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AvisoSinEnviar } from '@/features/envios/AvisoSinEnviar'
import { baseLocal } from '@/shared/offline/base'
import { enviosDe } from '@/shared/offline/cola'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { Vehiculo } from '../api/predioApi'
import { lugaresDePrueba, vehiculoDePrueba } from '../recepcion/recepcionDePrueba'
import { CambioDeLugarPage } from './CambioDeLugarPage'

const perfil = { ...perfilDePrueba, sucursal: { uuid: 'suc-pi', nombre: 'Parque Industrial' } }
const enElPredio: Vehiculo = {
  ...vehiculoDePrueba,
  ubicacion: 'Parque Industrial · D-9',
  en_predio: true,
}
const RUTA = `POST /predio/vehiculos/${vehiculoDePrueba.uuid}/ubicacion`

beforeEach(async () => {
  await (await baseLocal()).clear('envios')
})

function abrir(extra: Parameters<typeof stubApi>[0], vehiculos = [enElPredio]) {
  const llamadas = stubApi({
    'GET /identidad/me': ok({ uuid: perfil.uuid }),
    'GET /predio/lugares-libres': ok(lugaresDePrueba),
    'GET /predio/vehiculos': ok(vehiculos),
    ...extra,
  })
  renderWithProviders(
    <>
      <AvisoSinEnviar />
      <CambioDeLugarPage />
    </>,
    { perfil },
  )
  return llamadas
}
const buscar = () =>
  userEvent.type(screen.getByLabelText('RP o patente del vehículo'), 'zz999zz{Enter}')

it('lo pasa a un sector con lugar; el completo no se puede elegir', async () => {
  const llamadas = abrir({ [RUTA]: ok({}) })
  expect(await screen.findByRole('button', { name: /^D-2/ })).toBeDisabled()
  await buscar()
  expect(await screen.findByText('Ahora está en Parque Industrial · D-9')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^D-1/ })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: /^D-2/ }))
  await userEvent.click(screen.getByRole('button', { name: /^Pasarlo a/ }))

  expect(await screen.findByText(/^Listo\. Ahora está en .*D-2/)).toBeInTheDocument()
  expect(llamadas.filter(({ clave }) => clave === RUTA)).toHaveLength(1)
})

it('si el sector se llenó mientras tanto, lo dice y deja elegir otro para el mismo vehículo', async () => {
  abrir({ [RUTA]: () => jsonResponse(422, { message: 'El sector D-2 está completo.' }) })
  await buscar()
  await userEvent.click(await screen.findByRole('button', { name: /^D-2/ }))
  await userEvent.click(screen.getByRole('button', { name: /^Pasarlo a/ }))

  expect(await screen.findByText('El sector D-2 está completo.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Elegir otro lugar' }))
  expect(await screen.findByText('Ahora está en Parque Industrial · D-9')).toBeInTheDocument()
  expect(await enviosDe(perfil.uuid)).toEqual([])
})

it('al que todavía no se recibió no se lo puede mover', async () => {
  abrir({}, [{ ...vehiculoDePrueba, en_predio: false }])
  await buscar()
  expect(await screen.findByText(/no está en el predio: primero hay que recibirlo/)).toBeVisible()
})
