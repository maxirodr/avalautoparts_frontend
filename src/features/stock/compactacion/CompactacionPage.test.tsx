import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import { CompactacionPage } from './CompactacionPage'
import {
  candidatoConPendientes,
  candidatoLimpio,
  marca,
  marcaEsperando,
} from './compactacionDePrueba'

const CANDIDATOS = 'GET /stock/compactaciones/candidatos'
const LISTA = 'GET /stock/compactaciones'
const RETIRO = 'POST /stock/compactaciones/compactacion-1/retiro'

const abrir = (
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  ...permisos: Permission[]
) => {
  const llamadas = stubApi(respuestas)
  renderWithProviders(<CompactacionPage />, { perfil: { ...perfilDePrueba, permisos } })
  return llamadas
}
const tarjeta = (nombre: string) => within(screen.getByRole('listitem', { name: nombre }))

it('quien marca ve los candidatos con sus cuentas y lo pendiente en palabras del servidor', async () => {
  abrir({ [CANDIDATOS]: pagina([candidatoLimpio, candidatoConPendientes]) }, 'stock.compactar')
  const limpio = within(await screen.findByRole('listitem', { name: 'RP 99001' }))
  expect(limpio.getByText('Volkswagen Amarok 2016')).toBeInTheDocument()
  expect(limpio.getByText('Está en Zona A · Sector 3')).toBeInTheDocument()
  for (const [cuenta, valor] of [
    ['Pedidas', '31'],
    ['Vendidas', '30'],
    ['En depósito', '11'],
    ['En el vehículo', '0'],
    ['Faltantes', '1'],
  ] as const) {
    expect(limpio.getByText(cuenta).nextElementSibling).toHaveTextContent(valor)
  }
  expect(limpio.getByRole('link', { name: 'Ver el detalle' })).toHaveAttribute(
    'href',
    '/stock/compactacion/vehiculos/caso-1',
  )
  const pendiente = tarjeta('RP 99002')
  expect(pendiente.getByText('Tiene 1 orden de desarme abierta.')).toBeInTheDocument()
  expect(
    pendiente.getByText('Con esto pendiente, marcarlo pide la autorización de un superior.'),
  ).toBeInTheDocument()
})

it('lo marcado dice que sigue ocupando su lugar; el lugar queda libre recién al registrar el retiro', async () => {
  let retirado = false
  const llamadas = abrir(
    {
      [CANDIDATOS]: pagina([]),
      [LISTA]: () => pagina(retirado ? [] : [{ ...candidatoLimpio, compactacion: marca }])(),
      [RETIRO]: () => {
        retirado = true
        return ok(
          { ...marca, estado: 'retirada', ocupa_su_lugar: false, lugar_liberado: 'A-3' },
          'Quedó registrado que se lo llevaron a compactar: A-3 quedó libre.',
        )()
      },
    },
    'stock.compactar',
  )
  await userEvent.click(await screen.findByRole('tab', { name: 'Listos para compactar' }))
  const marcado = within(await screen.findByRole('listitem', { name: 'RP 99001' }))
  expect(
    marcado.getByText('Sigue ocupando su lugar (Zona A · Sector 3) hasta que se lo lleven.'),
  ).toBeInTheDocument()
  expect(screen.queryByText(/qued[óo] libre/i)).toBeNull()

  await userEvent.click(
    marcado.getByRole('button', { name: 'Registrar que se lo llevaron: RP 99001' }),
  )
  const ventana = within(screen.getByRole('dialog', { name: '¿Se llevaron RP 99001?' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Sí, se lo llevaron' }))

  expect(
    await screen.findByText('Quedó registrado que se lo llevaron a compactar: A-3 quedó libre.'),
  ).toBeVisible()
  expect(await screen.findByText('No hay vehículos listos para compactar')).toBeVisible()
  expect(
    llamadas.filter(({ clave }) => clave.startsWith('POST')).map(({ clave }) => clave),
  ).toEqual([RETIRO])
  expect(llamadas.find(({ clave }) => clave === LISTA)?.query.get('estado')).toBe('marcada')
})

it('lo que espera a un superior enlaza al pedido de autorización', async () => {
  abrir(
    {
      [CANDIDATOS]: pagina([]),
      [LISTA]: pagina([{ ...candidatoConPendientes, compactacion: marcaEsperando }]),
    },
    'stock.autorizar_compactacion',
  )
  await userEvent.click(await screen.findByRole('tab', { name: 'Esperando autorización' }))
  const esperando = within(await screen.findByRole('listitem', { name: 'RP 99002' }))
  expect(esperando.getByRole('link', { name: 'Ver el pedido de autorización' })).toHaveAttribute(
    'href',
    '/autorizaciones/autorizacion-1',
  )
  // Quien solo autoriza no registra retiros.
  expect(screen.queryByRole('button', { name: /Registrar que se lo llevaron/ })).toBeNull()
})

it('quien solo mueve vehículos ve lo marcado y registra el retiro, sin los candidatos ni el detalle', async () => {
  const llamadas = abrir(
    { [LISTA]: pagina([{ ...candidatoLimpio, compactacion: marca }]) },
    'predio.cambiar_ubicacion',
  )
  const marcado = within(await screen.findByRole('listitem', { name: 'RP 99001' }))
  expect(screen.queryByRole('tab', { name: 'Candidatos' })).toBeNull()
  expect(marcado.queryByRole('link', { name: 'Ver el detalle' })).toBeNull()
  expect(marcado.getByRole('button', { name: /Registrar que se lo llevaron/ })).toBeVisible()
  expect(llamadas.some(({ clave }) => clave === CANDIDATOS)).toBe(false)
})

it('vacío y error: dice que no hay candidatos y muestra el mensaje del servidor', async () => {
  abrir(
    {
      [CANDIDATOS]: pagina([]),
      [LISTA]: () => jsonResponse(500, { message: 'No se pudo leer la lista.' }),
    },
    'stock.compactar',
  )
  expect(await screen.findByText('No hay vehículos para compactar')).toBeVisible()
  await userEvent.click(screen.getByRole('tab', { name: 'Ya se los llevaron' }))
  expect(await screen.findByText('No se pudo leer la lista.')).toBeVisible()
})

it('desde el pedido de autorización abre directo en los que esperan', async () => {
  stubApi({ [LISTA]: pagina([{ ...candidatoConPendientes, compactacion: marcaEsperando }]) })
  renderWithProviders(<CompactacionPage />, {
    perfil: { ...perfilDePrueba, permisos: ['stock.autorizar_compactacion'] },
    path: '/stock/compactacion',
    entry: '/stock/compactacion?ver=esperando_autorizacion',
  })
  expect(await screen.findByRole('listitem', { name: 'RP 99002' })).toBeVisible()
  expect(screen.getByRole('tab', { name: 'Esperando autorización' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})
