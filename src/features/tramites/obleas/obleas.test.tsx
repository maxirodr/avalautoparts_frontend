import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import {
  administracion,
  oblea,
  planilla,
  pregunta,
  resumenDeObleas,
  supervision,
} from '../tramitesDePrueba'
import { loQueFalta, loQueLlego } from './loQueLlego'
import { ParaPegarPage } from './ParaPegarPage'
import { StockDeObleasPage } from './StockDeObleasPage'

const compra = {
  uuid: 'com-1',
  tipo: 'definitiva',
  compradas: 60,
  comprada_el: '2026-10-01',
  llegaron: 50,
  llegada_el: '2026-10-05',
  observacion: null,
  comprobante_uuid: null,
}
const api = {
  'GET /tramites/obleas/resumen': ok(resumenDeObleas),
  'GET /tramites/obleas': pagina([oblea]),
  'GET /tramites/obleas/compras': pagina([compra]),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('StockDeObleasPage', () => {
  it('muestra las cuentas y avisa cuando hay que reponer', async () => {
    stubApi(api)
    renderWithProviders(<StockDeObleasPage />, { perfil: administracion })
    expect(await screen.findByText('10 todavía sin llegar')).toBeVisible()
    expect(screen.getByRole('region', { name: 'Reponer obleas' })).toHaveTextContent(
      'Quedan 10 y conviene tener 45',
    )
    expect(await screen.findByText('AB00000001')).toBeVisible()
  })

  it('arranca en el estado que dice la dirección', async () => {
    const llamadas = stubApi(api)
    renderWithProviders(<StockDeObleasPage />, {
      perfil: administracion,
      entry: '/?estado=dada_de_baja',
    })
    expect(await screen.findByLabelText('Estado')).toHaveValue('dada_de_baja')
    const pedido = llamadas.find(({ clave }) => clave === 'GET /tramites/obleas')
    expect(pedido?.query.get('estado')).toBe('dada_de_baja')
  })

  it('registra una pérdida con su motivo', async () => {
    const llamadas = stubApi({
      ...api,
      'POST /tramites/obleas/obl-1/perdida': ok(
        { ...oblea, estado: 'dada_de_baja' },
        'La oblea salió del stock.',
      ),
    })
    renderWithProviders(<StockDeObleasPage />, { perfil: administracion })
    await userEvent.click(
      await screen.findByRole('button', { name: 'Perdida o dañada: AB00000001' }),
    )
    await userEvent.type(screen.getByLabelText('Qué pasó'), 'Se rompió al despegarla')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('La oblea salió del stock.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      motivo: 'Se rompió al despegarla',
    })
  })

  it('carga una serie que llegó y confirma si el servidor pregunta', async () => {
    const llamadas = stubApi({
      ...api,
      'POST /tramites/obleas/compras/com-1/llegadas': ({ body }: LlamadaApi) =>
        JSON.stringify(body).includes('"confirmar":true')
          ? jsonResponse(200, { data: compra, message: 'Se cargaron 20 obleas.' })
          : jsonResponse(409, pregunta('Llegan más de las que se compraron.')),
    })
    renderWithProviders(<StockDeObleasPage />, { perfil: administracion })
    await userEvent.click(await screen.findByRole('button', { name: /^Llegaron obleas/ }))
    const cargar = screen.getByRole('button', { name: 'Cargar las obleas' })
    await userEvent.click(cargar)
    expect(await screen.findByText('Elegí qué día llegaron.')).toBeVisible()

    await userEvent.type(screen.getByLabelText('Qué día llegaron'), '2026-10-06')
    await userEvent.type(screen.getByLabelText('Desde'), 'AB00000051')
    await userEvent.type(screen.getByLabelText('Hasta'), 'AB00000070')
    await userEvent.click(cargar)
    const ventana = await screen.findByRole('dialog', { name: 'Antes de seguir' })
    await userEvent.click(within(ventana).getByRole('button', { name: 'Sí, seguir' }))

    expect(await screen.findByText('Se cargaron 20 obleas.')).toBeVisible()
    expect(llamadas.filter(({ clave }) => clave.startsWith('POST')).at(-1)?.body).toEqual({
      desde: 'AB00000051',
      hasta: 'AB00000070',
      fecha: '2026-10-06',
      confirmar: true,
    })
  })

  it('supervisión lo mira sin registrar nada', async () => {
    stubApi(api)
    renderWithProviders(<StockDeObleasPage />, { perfil: supervision })
    expect(await screen.findByText('AB00000001')).toBeVisible()
    expect(screen.queryByRole('button', { name: /Registrar|Perdida|Llegaron/ })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Compras al ente' })).toBeNull()
  })
})

describe('ParaPegarPage', () => {
  it('deja abrir la planilla del ente de esa oblea para imprimirla', async () => {
    stubApi({
      'GET /tramites/obleas/para-pegar': pagina([
        { ...oblea, estado: 'asignada', pieza: 'Puerta inventada', tramite_uuid: 'tra-1', rp: 100 },
      ]),
      'GET /tramites/tra-1/planillas': ok([planilla]),
    })
    renderWithProviders(<ParaPegarPage />, {
      perfil: { ...supervision, permisos: ['stock.pegar_oblea'] },
    })
    await userEvent.click(
      await screen.findByRole('button', { name: 'Planilla de RP 100 · AB00000001' }),
    )
    expect(
      await screen.findByRole('link', { name: 'Abrir para imprimir: planilla-inventada.pdf' }),
    ).toHaveAttribute('href', expect.stringContaining('/archivos/arc-1'))
  })
})

describe('loQueLlego', () => {
  const campos = { fecha: '2026-10-06', desde: ' A1 ', hasta: 'A3', numeros: 'B1\nB2, B3;\n\n' }

  it('manda la serie o la lista, nunca las dos', () => {
    expect(loQueLlego(true, campos)).toEqual({ desde: 'A1', hasta: 'A3' })
    expect(loQueLlego(false, campos)).toEqual({ numeros: ['B1', 'B2', 'B3'] })
  })

  it('no manda nada sin fecha o sin números', () => {
    expect(loQueFalta(true, campos)).toBeNull()
    expect(loQueFalta(true, { ...campos, hasta: ' ' })).not.toBeNull()
    expect(loQueFalta(false, { ...campos, fecha: '' })).not.toBeNull()
  })
})
