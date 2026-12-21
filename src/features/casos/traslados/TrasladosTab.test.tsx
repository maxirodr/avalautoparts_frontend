import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import type { FichaDelCaso } from '../api/fichaApi'
import { fichaDelCaso } from '../casosDePrueba'
import { FichaDelCasoLayout } from '../ficha/FichaDelCasoLayout'
import { enLaLoma, lugares, transporte, traslado } from './trasladosDePrueba'
import { TrasladosTab } from './TrasladosTab'

afterEach(() => {
  vi.unstubAllGlobals()
})

const respuestas = (ficha: Partial<FichaDelCaso>) => ({
  'GET /casos/caso-1': ok({ ...fichaDelCaso, ...ficha }),
  'GET /predio/ubicaciones': ok(lugares),
  'GET /casos/transportes': pagina([transporte]),
})
function abrir(permisos: Permission[]) {
  renderWithProviders(<FichaDelCasoLayout />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/casos/:uuid',
    entry: '/casos/caso-1',
    children: <TrasladosTab />,
  })
}

describe('Los traslados del caso', () => {
  it('emite la orden desde donde está el vehículo, con el costo en centavos', async () => {
    const llamadas = stubApi({
      ...respuestas({ posicion: enLaLoma }),
      'POST /casos/caso-1/traslados': ok(traslado, 'Orden de traslado 7 emitida.'),
    })
    abrir(['casos.ver', 'casos.trasladar'])
    expect(await screen.findByText(/^Está parado en La Loma, desde/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Emitir una orden de traslado' }))
    const ventana = within(screen.getByRole('dialog'))
    expect(ventana.getByLabelText('Desde')).toHaveValue('ubi-1')
    expect(ventana.queryByRole('option', { name: 'Lugar dado de baja' })).toBeNull()

    await userEvent.selectOptions(ventana.getByLabelText('Hasta'), 'Parque Industrial')
    await userEvent.selectOptions(ventana.getByLabelText('Quién lo lleva'), 'Un tercero')
    await userEvent.type(ventana.getByLabelText('Costo (opcional)'), '150.000,50')
    await userEvent.click(ventana.getByRole('button', { name: 'Emitir la orden' }))
    expect(await ventana.findByText('Elegí el transporte.')).toBeVisible()
    await userEvent.selectOptions(ventana.getByLabelText('Transporte'), 'Grúas Ficticias')
    await userEvent.click(ventana.getByRole('button', { name: 'Emitir la orden' }))

    expect(await screen.findByText('Orden de traslado 7 emitida.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      origen: 'ubi-1',
      destino: 'ubi-2',
      primera_parada: null,
      grua_propia: false,
      transporte: 'tr-1',
      chofer: null,
      costo: 15000050,
      comentario: null,
    })
  })

  it('registra la salida con la hora de acá; con una orden abierta no se emite otra', async () => {
    const llamadas = stubApi({
      ...respuestas({ posicion: enLaLoma, traslados: [traslado] }),
      'POST /casos/tramos/tramo-1/salida': ok(traslado, 'Quedó registrada la salida.'),
    })
    abrir(['casos.ver', 'casos.trasladar'])
    expect(await screen.findByText('La Loma → Parque Industrial')).toBeVisible()
    expect(screen.getByText(/^Grúas Ficticias · \$\s150\.000,50$/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Emitir una orden de traslado' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Registrar la salida' }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.type(ventana.getByLabelText('Cuándo'), '2026-12-21T09:30')
    await userEvent.click(ventana.getByRole('button', { name: 'Registrar la salida' }))

    expect(await screen.findByText('Quedó registrada la salida.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      fecha: '2026-12-21T09:30:00-03:00',
    })
  })

  it('quien solo mira el caso ve los tramos y no puede moverlos', async () => {
    stubApi(respuestas({ traslados: [traslado] }))
    abrir(['casos.ver'])
    expect(await screen.findByText('La Loma → Parque Industrial')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Registrar la salida' })).toBeNull()
    expect(screen.getByText(/Todavía no se sabe dónde está/)).toBeVisible()
  })
})
