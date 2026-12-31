import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { AutorizacionesPage } from './AutorizacionesPage'
import { AutorizacionPage } from './AutorizacionPage'

const pedido = {
  uuid: 'aut-1',
  tipo: 'accion_de_prueba',
  accion: 'Anular un caso',
  resumen: 'Anular el caso 100',
  motivo: 'Está cargado dos veces.',
  estado: 'pendiente',
  estado_etiqueta: 'Esperando autorización',
  sujeto: { tipo: 'caso', uuid: 'cas-1' },
  solicitada_por: { uuid: 'per-1', nombre: 'Persona Prueba' },
  solicitada_at: '2026-10-06T10:00:00Z',
  resuelta_por: null,
  resuelta_at: null,
  motivo_resolucion: null,
  puede_resolver: true,
}
const resuelto = {
  ...pedido,
  estado: 'rechazada',
  estado_etiqueta: 'Rechazada',
  resuelta_por: { uuid: 'per-2', nombre: 'Superior Prueba' },
  resuelta_at: '2026-10-06T11:00:00Z',
  motivo_resolucion: 'No corresponde.',
  puede_resolver: false,
}
const opciones = { perfil: perfilDePrueba }

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AutorizacionesPage', () => {
  it('para rechazar pide el motivo, y lo manda', async () => {
    const llamadas = stubApi({
      'GET /identidad/autorizaciones/pendientes': pagina([pedido]),
      'POST /identidad/autorizaciones/aut-1/rechazar': ok(resuelto, 'Rechazaste el pedido.'),
    })
    renderWithProviders(<AutorizacionesPage />, opciones)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Rechazar: Anular el caso 100' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }))
    expect(
      await screen.findByText('Contá por qué lo rechazás: le llega a quien lo pidió.'),
    ).toBeVisible()
    expect(llamadas.some(({ clave }) => clave.startsWith('POST'))).toBe(false)

    await userEvent.type(screen.getByLabelText('Motivo'), 'No corresponde.')
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }))
    expect(await screen.findByText('Rechazaste el pedido.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      motivo: 'No corresponde.',
    })
  })

  it('autorizar no exige comentario; si el servidor no puede aplicarlo, muestra por qué', async () => {
    const respuestas = [
      jsonResponse(422, { message: 'El caso ya estaba anulado.', errors: { regla: 'x' } }),
      jsonResponse(200, { data: resuelto, message: 'Lo autorizaste: ya se aplicó.' }),
    ]
    const llamadas = stubApi({
      'GET /identidad/autorizaciones/pendientes': pagina([pedido]),
      'POST /identidad/autorizaciones/aut-1/aprobar': () =>
        respuestas.shift() ?? jsonResponse(500, {}),
    })
    renderWithProviders(<AutorizacionesPage />, opciones)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Autorizar: Anular el caso 100' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Autorizar' }))
    expect(await screen.findByText('El caso ya estaba anulado.')).toBeVisible()

    await userEvent.click(screen.getByRole('button', { name: 'Autorizar' }))
    expect(await screen.findByText('Lo autorizaste: ya se aplicó.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({})
  })

  it('lo que pedí muestra el estado, sin botones para responder', async () => {
    stubApi({
      'GET /identidad/autorizaciones/pendientes': pagina([]),
      'GET /identidad/autorizaciones/mias': pagina([{ ...pedido, puede_resolver: false }]),
    })
    renderWithProviders(<AutorizacionesPage />, opciones)
    expect(await screen.findByText('Ningún pedido espera tu respuesta')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Lo que pediste' }))

    expect(await screen.findByText('Esperando autorización')).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Autorizar/ })).toBeNull()
  })

  it('qué pide autorización solo lo ve quien edita parámetros, y lo fijo no se apaga', async () => {
    const tipo = { tipo: 'a', accion: 'Anular un caso', requiere: true, se_puede_desactivar: false }
    const otro = { tipo: 'b', accion: 'Otra acción', requiere: true, se_puede_desactivar: true }
    const llamadas = stubApi({
      'GET /identidad/autorizaciones/pendientes': pagina([]),
      'GET /identidad/autorizaciones/tipos': ok([tipo, otro]),
      'PUT /identidad/autorizaciones/tipos/b': ok(
        [tipo, { ...otro, requiere: false }],
        'Se guardaron los cambios.',
      ),
    })
    const { unmount } = renderWithProviders(<AutorizacionesPage />, opciones)
    expect(screen.queryByRole('button', { name: 'Qué pide autorización' })).toBeNull()
    unmount()

    renderWithProviders(<AutorizacionesPage />, {
      perfil: { ...perfilDePrueba, permisos: ['parametros.editar'] },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Qué pide autorización' }))
    expect(
      await screen.findByRole('checkbox', { name: 'Pedir autorización para Anular un caso' }),
    ).toBeDisabled()
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Pedir autorización para Otra acción' }),
    )
    expect(await screen.findByText('Se guardaron los cambios.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({ requiere: false })
  })

  it('quien solo consulta ve qué pide autorización, sin casilleros para cambiarlo', async () => {
    const tipo = { tipo: 'a', accion: 'Anular un caso', requiere: true, se_puede_desactivar: false }
    const otro = { tipo: 'b', accion: 'Otra acción', requiere: false, se_puede_desactivar: true }
    stubApi({
      'GET /identidad/autorizaciones/pendientes': pagina([]),
      'GET /identidad/autorizaciones/tipos': ok([tipo, otro]),
    })
    renderWithProviders(<AutorizacionesPage />, {
      perfil: { ...perfilDePrueba, permisos: ['identidad.consultar'] },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Qué pide autorización' }))

    const tabla = await screen.findByRole('table', { name: 'Qué pide autorización' })
    expect(within(tabla).getByRole('row', { name: /Anular un caso/ })).toHaveTextContent(
      'Pide autorización',
    )
    expect(within(tabla).getByRole('row', { name: /Otra acción/ })).toHaveTextContent(
      'No pide autorización',
    )
    expect(screen.getByText('Desde acá no podés cambiar nada.')).toBeVisible()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})

describe('AutorizacionPage', () => {
  it('un pedido respondido dice quién contestó y qué', async () => {
    stubApi({ 'GET /identidad/autorizaciones/aut-1': ok(resuelto) })
    renderWithProviders(<AutorizacionPage />, {
      ...opciones,
      path: '/autorizaciones/:uuid',
      entry: '/autorizaciones/aut-1',
    })

    expect(await screen.findByRole('heading', { name: 'Anular un caso' })).toBeVisible()
    expect(screen.getByText('No corresponde.')).toBeVisible()
    expect(screen.getByText(/Superior Prueba/)).toBeVisible()
    expect(screen.queryByRole('button', { name: /Autorizar/ })).toBeNull()
  })

  it('el pedido que espera sobre una orden de desarme lleva a esa orden', async () => {
    stubApi({
      'GET /identidad/autorizaciones/aut-1': ok({
        ...pedido,
        accion: 'Corregir el stock por un rechazo',
        sujeto: { tipo: 'orden_desarme', uuid: 'orden-3' },
      }),
    })
    renderWithProviders(<AutorizacionPage />, {
      ...opciones,
      path: '/autorizaciones/:uuid',
      entry: '/autorizaciones/aut-1',
    })
    expect(await screen.findByRole('link', { name: 'Ver la orden de desarme' })).toHaveAttribute(
      'href',
      '/ordenes/ver/orden-3',
    )
  })
})
