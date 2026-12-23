import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { baseLocal } from '@/shared/offline/base'
import { enviosDe } from '@/shared/offline/cola'
import { enviarPendientes } from '@/shared/offline/emisor'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { Vehiculo } from '../api/predioApi'
import { lugaresDePrueba, piezasDePrueba, vehiculoDePrueba } from '../recepcion/recepcionDePrueba'
import { RecepcionPage } from './RecepcionPage'

const receptor: Perfil = {
  ...perfilDePrueba,
  permisos: ['predio.recibir', 'predio.ubicar'],
  sucursal: { uuid: 'suc-pi', nombre: 'Parque Industrial' },
}
const sinRed = () => {
  throw new TypeError('sin red')
}

function abrir(
  vehiculos: Vehiculo[] = [vehiculoDePrueba],
  piezas = piezasDePrueba,
  perfil: Perfil = receptor,
) {
  const respuestas = {
    'GET /identidad/me': ok({ uuid: receptor.uuid }),
    'GET /predio/vehiculos': ok(vehiculos),
    'GET /predio/vehiculos-esperados': ok(vehiculos.map((uno) => ({ ...uno, piezas }))),
    'GET /predio/lugares-libres': ok(lugaresDePrueba),
    'GET /predio/vehiculos/caso-1/piezas': ok(piezas),
    'POST /predio/recepciones': ok({}),
    'POST /predio/vehiculos-por-identificar': ok({}),
  }
  const llamadas = stubApi(respuestas)
  const vista = renderWithProviders(<RecepcionPage />, { perfil })
  return { llamadas, respuestas, ...vista }
}

const buscar = async (texto = 'zz999zz') => {
  await userEvent.type(screen.getByLabelText('Patente del vehículo que llega'), `${texto}{Enter}`)
}
const tocar = async (nombre: string | RegExp) => {
  await userEvent.click(await screen.findByRole('button', { name: nombre }))
}
const enviado = async () => (await enviosDe(receptor.uuid)).at(-1)

beforeEach(async () => {
  localStorage.clear()
  await (await baseLocal()).clear('envios')
  await (await baseLocal()).clear('respaldos')
  vi.stubGlobal('scrollTo', vi.fn())
  // jsdom no arma direcciones para mostrar un archivo.
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:foto')
})

it('quien solo mira busca el vehículo y ve qué trae, sin recibirlo ni registrar otro', async () => {
  const { llamadas } = abrir([vehiculoDePrueba], piezasDePrueba, {
    ...receptor,
    permisos: ['predio.consultar'],
  })
  await userEvent.type(screen.getByLabelText('Patente, chasis o RP del vehículo'), 'zz999zz{Enter}')

  expect(await screen.findByRole('heading', { name: 'Apto para desarmar' })).toBeInTheDocument()
  const piezas = within(await screen.findByRole('region', { name: 'Piezas del vehículo' }))
  expect(piezas.getByText('Faro derecho')).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /Seguir|Marcar|por identificar/ }),
  ).not.toBeInTheDocument()
  expect(llamadas.some(({ clave }) => clave.startsWith('POST'))).toBe(false)
})

it('lo primero es si está apto y el RP; el sector completo no se puede elegir', async () => {
  abrir()
  await buscar()

  expect(await screen.findByRole('heading', { name: 'Apto para desarmar' })).toBeInTheDocument()
  expect(screen.getByText('99001')).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: /D-1 Completo/ })).toBeDisabled()
  expect(screen.getByRole('button', { name: /Seguir/ })).toBeDisabled()
  await tocar(/D-2 3 libres/)
  expect(screen.getByRole('button', { name: /Seguir/ })).toBeEnabled()
})

it('manda solo las diferencias y lo visto; lo que no se tocó no viaja', async () => {
  abrir()
  await buscar()
  await tocar(/D-2/)
  await tocar('Marcar una pieza')
  const faro = screen.getByRole('listitem', { name: 'Faro derecho' })
  await userEvent.click(within(faro).getByRole('button', { name: 'Falta' }))
  const cubierta = screen.getByRole('listitem', { name: 'Cubierta' })
  await userEvent.click(within(cubierta).getByRole('button', { name: 'Está bien' }))
  await tocar('Listo')
  expect(screen.getByText(/Las otras 2 quedan cargadas/)).toBeInTheDocument()
  await tocar(/Seguir/)
  await userEvent.type(screen.getByLabelText('Comentario del receptor'), 'Vino suelto')
  await tocar('Dar por recibido')

  await screen.findByText(/No enviado todavía/)
  expect((await enviado())?.cuerpo).toMatchObject({
    caso_uuid: 'caso-1',
    sector_uuid: 'sector-2',
    comentario: 'Vino suelto',
    diferencias: [{ pieza_uuid: 'pieza-1', tipo: 'falta', quedan: 0 }],
    piezas_confirmadas: ['pieza-3'],
  })
  await enviarPendientes(receptor.uuid)
  expect(await screen.findByText(/El mostrador ya ve sus piezas/)).toBeInTheDocument()
})

it('el no apto muestra su motivo y se recibe igual', async () => {
  abrir([{ ...vehiculoDePrueba, apto: false, motivo_no_apto: 'Falta la baja.' }])
  await buscar()
  expect(await screen.findByRole('heading', { name: 'No apto para desarmar' })).toBeInTheDocument()
  expect(screen.getByText('Falta la baja.')).toBeInTheDocument()
  await tocar(/D-2/)
  expect(screen.getByRole('button', { name: /Seguir/ })).toBeEnabled()
})

it('el que no está cargado se registra igual, con la patente que se buscó', async () => {
  abrir([])
  await buscar('ZZ888ZZ')
  await tocar('Registrar por identificar')
  expect(screen.getByLabelText('Patente, si se ve')).toHaveValue('ZZ888ZZ')
  await tocar(/Descarga/)
  await tocar(/Seguir/)
  await tocar('Dar por recibido')

  await waitFor(async () => {
    expect(await enviado()).toMatchObject({
      path: '/predio/vehiculos-por-identificar',
      cuerpo: { dominio: 'ZZ888ZZ', sector_uuid: 'sector-3' },
    })
  })
})

it('un 08 se recibe sin cargar piezas', async () => {
  abrir([{ ...vehiculoDePrueba, tipo_caso: 'formulario_08' }], [])
  await buscar()
  expect(await screen.findByText(/se recibe sin cargar piezas/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Marcar/ })).not.toBeInTheDocument()
})

it('sin señal busca entre los guardados en el celular, con sus piezas', async () => {
  const { respuestas } = abrir()
  await waitFor(async () => {
    expect(await (await baseLocal()).count('respaldos')).toBe(1)
  })
  stubApi({
    ...respuestas,
    'GET /predio/vehiculos': sinRed,
    'GET /predio/vehiculos-esperados': sinRed,
    'GET /predio/vehiculos/caso-1/piezas': sinRed,
  })
  await buscar('zz 999 zz')
  expect(await screen.findByText('99001')).toBeInTheDocument()
  expect(await screen.findByText(/sus 3 piezas/)).toBeInTheDocument()
})

it('si se cierra la app a mitad de camino, la recepción sigue donde estaba', async () => {
  const { unmount } = abrir()
  await buscar()
  await tocar(/D-2/)
  await waitFor(() => {
    expect(JSON.stringify(localStorage)).toContain('sector-2')
  })
  unmount()
  abrir()
  expect(await screen.findByText('99001')).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: /D-2/ })).toHaveAttribute('aria-pressed', 'true')
})

it('al ya recibido no se lo recibe otra vez: se le suman fotos y salen solas', async () => {
  abrir([{ ...vehiculoDePrueba, en_predio: true, ubicacion: 'D-2', recepcion_uuid: 'rec-1' }])
  await buscar()
  expect(await screen.findByText(/ya está recibido. Está en D-2/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Seguir/ })).not.toBeInTheDocument()

  await userEvent.upload(
    screen.getByLabelText('Sacar foto'),
    new File(['foto'], 'foto.jpg', { type: 'image/jpeg' }),
  )
  expect(await screen.findByRole('img', { name: 'Foto 1' })).toBeInTheDocument()
  await waitFor(async () => {
    expect(await enviado()).toMatchObject({
      path: '/predio/recepciones/rec-1/fotos',
      estado: 'pendiente',
      dependeDe: null,
    })
  })
})
