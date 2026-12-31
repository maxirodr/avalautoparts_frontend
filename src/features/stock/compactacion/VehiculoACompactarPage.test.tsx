import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import {
  detalleConPendientes,
  detalleLimpio,
  detallePartido,
  marca,
  marcaEsperando,
} from './compactacionDePrueba'
import { VehiculoACompactarPage } from './VehiculoACompactarPage'

const abrir = (
  caso: string,
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  ...permisos: Permission[]
) => {
  const llamadas = stubApi(respuestas)
  renderWithProviders(<VehiculoACompactarPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/stock/compactacion/vehiculos/:caso',
    entry: `/stock/compactacion/vehiculos/${caso}`,
  })
  return llamadas
}
const mandados = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => !clave.startsWith('GET')).map(({ clave, body }) => [clave, body])
const SI = 'Sí, marcarlo listo para compactar'

it('muestra lo que sigue puesto con lo señado y lo que tiene orden abierta, más faltantes y depósito', async () => {
  abrir(
    'caso-2',
    { 'GET /stock/compactaciones/vehiculos/caso-2': ok(detalleConPendientes) },
    'stock.autorizar_compactacion',
  )
  expect(await screen.findByRole('heading', { level: 1, name: 'RP 99002' })).toBeInTheDocument()
  const puestas = within(screen.getByRole('list', { name: 'Sigue puesto: Vehículo entero' }))
  const [capot, motor] = puestas.getAllByRole('listitem')
  expect(capot).toHaveTextContent('Capot')
  expect(capot).toHaveTextContent('Señada')
  expect(motor).toHaveTextContent('Motor semiarmado')
  expect(motor).toHaveTextContent('Con orden abierta')
  expect(
    screen.getByText('Tiene 1 pieza puesta que está señada, comprometida o vendida.'),
  ).toBeInTheDocument()
  expect(screen.getByText('No tiene piezas registradas como faltantes.')).toBeInTheDocument()
  // Quien solo autoriza mira: no marca.
  expect(screen.queryByRole('button', { name: /Marcar listo para compactar/ })).toBeNull()
})

it('sin nada puesto ni pendiente se marca con un sí; queda marcado y sigue ocupando su lugar', async () => {
  let marcado = false
  const [unidad] = detalleLimpio.a_compactar
  const llamadas = abrir(
    'caso-1',
    {
      'GET /stock/compactaciones/vehiculos/caso-1': () =>
        ok(
          marcado
            ? { ...detalleLimpio, a_compactar: [{ ...unidad, compactacion: marca }] }
            : detalleLimpio,
        )(),
      'POST /stock/compactaciones/vehiculos/caso-1': () => {
        marcado = true
        return ok(
          marca,
          'Quedó listo para compactar. Sigue ocupando su lugar hasta que se lo lleven.',
        )()
      },
    },
    'stock.compactar',
  )
  await userEvent.click(await screen.findByRole('button', { name: /Marcar listo para compactar/ }))
  const ventana = within(screen.getByRole('dialog', { name: '¿Está seguro de compactarlo?' }))
  expect(ventana.getByText(/Marcarlo no deja libre su lugar/)).toBeInTheDocument()
  await userEvent.click(ventana.getByRole('button', { name: SI }))

  expect(
    await screen.findByText(
      'Quedó listo para compactar. Sigue ocupando su lugar hasta que se lo lleven.',
    ),
  ).toBeVisible()
  expect(
    await screen.findByText('Sigue ocupando su lugar (Zona A · Sector 3) hasta que se lo lleven.'),
  ).toBeVisible()
  expect(screen.queryByText(/qued[óo] libre/i)).toBeNull()
  expect(mandados(llamadas)).toEqual([
    [
      'POST /stock/compactaciones/vehiculos/caso-1',
      { desde: 'lista', estructura: null, confirmada: true, motivo: null },
    ],
  ])
})

it('con piezas puestas pide el motivo; con pendientes queda esperando y enlaza a la autorización', async () => {
  let esperando = false
  const [unidad] = detalleConPendientes.a_compactar
  const llamadas = abrir(
    'caso-2',
    {
      'GET /stock/compactaciones/vehiculos/caso-2': () =>
        ok(
          esperando
            ? {
                ...detalleConPendientes,
                a_compactar: [{ ...unidad, compactacion: marcaEsperando }],
              }
            : detalleConPendientes,
        )(),
      'POST /stock/compactaciones/vehiculos/caso-2': () => {
        esperando = true
        return ok(
          marcaEsperando,
          'Tiene algo pendiente: quedó esperando la autorización de un superior.',
        )()
      },
    },
    'stock.compactar',
  )
  await userEvent.click(await screen.findByRole('button', { name: /Marcar listo para compactar/ }))
  const ventana = within(screen.getByRole('dialog', { name: '¿Está seguro de compactarlo?' }))
  expect(ventana.getByText('Todavía tiene 2 piezas puestas: se van con él.')).toBeInTheDocument()
  await userEvent.click(ventana.getByRole('button', { name: SI }))
  expect(
    await ventana.findByText('Decí por qué se compacta: el motivo queda registrado.'),
  ).toBeVisible()
  expect(mandados(llamadas)).toEqual([])

  await userEvent.type(ventana.getByLabelText('Por qué se compacta'), 'No vale la pena desarmarlo')
  await userEvent.click(ventana.getByRole('button', { name: SI }))
  expect(
    await screen.findByText(
      'Tiene algo pendiente: quedó esperando la autorización de un superior.',
    ),
  ).toBeVisible()
  expect(
    await screen.findByRole('link', { name: 'Ver el pedido de autorización' }),
  ).toHaveAttribute('href', '/autorizaciones/autorizacion-1')
  expect(mandados(llamadas)[0]?.[1]).toEqual({
    desde: 'lista',
    estructura: null,
    confirmada: true,
    motivo: 'No vale la pena desarmarlo',
  })
})

it('el vehículo partido se marca por parte: manda la parte elegida', async () => {
  const llamadas = abrir(
    'caso-3',
    {
      'GET /stock/compactaciones/vehiculos/caso-3': ok(detallePartido),
      'POST /stock/compactaciones/vehiculos/caso-3': ok(marca, 'Quedó listo para compactar.'),
    },
    'stock.compactar',
  )
  expect(await screen.findByRole('region', { name: 'Chasis' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Marcar listo para compactar: Cabina' }))
  const ventana = within(screen.getByRole('dialog', { name: '¿Está seguro de compactarlo?' }))
  expect(ventana.getByLabelText('Qué parte se compacta')).toHaveDisplayValue(
    'Cabina · Centro · Al fondo',
  )
  expect(ventana.getByText('Cabina del RP 99003')).toBeInTheDocument()
  await userEvent.click(ventana.getByRole('button', { name: SI }))
  expect(await screen.findByText('Quedó listo para compactar.')).toBeVisible()
  expect(mandados(llamadas)[0]?.[1]).toMatchObject({ estructura: 'estructura-cabina' })
})

it('si el servidor no lo deja compactar, muestra su motivo', async () => {
  abrir(
    'caso-1',
    {
      'GET /stock/compactaciones/vehiculos/caso-1': ok({ ...detalleLimpio, dado_de_baja: false }),
      'POST /stock/compactaciones/vehiculos/caso-1': () =>
        jsonResponse(422, {
          message:
            'Solo se compacta un vehículo dado de baja: este todavía no tiene cargada su baja.',
          errors: { regla: 'vehiculo_sin_baja' },
        }),
    },
    'stock.compactar',
  )
  expect(
    await screen.findByText(/todavía no tiene cargada su baja: solo se compacta/),
  ).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: /Marcar listo para compactar/ }))
  await userEvent.click(screen.getByRole('button', { name: SI }))
  expect(
    await screen.findByText(
      'Solo se compacta un vehículo dado de baja: este todavía no tiene cargada su baja.',
    ),
  ).toBeVisible()
})
