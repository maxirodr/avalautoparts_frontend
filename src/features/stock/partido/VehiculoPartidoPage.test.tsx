import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { depositoDePrueba } from '../deposito/depositoDePrueba'
import { cabinaDePrueba, chasisDePrueba, vehiculoEntero, vehiculoPartido } from './partidoDePrueba'
import { VehiculoPartidoPage } from './VehiculoPartidoPage'

const PIEZAS = 'GET /stock/vehiculos/caso-1/piezas'
const abrir = (
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  ...permisos: Permission[]
) => {
  const llamadas = stubApi(respuestas)
  renderWithProviders(<VehiculoPartidoPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/stock/vehiculos/:caso',
    entry: '/stock/vehiculos/caso-1',
  })
  return llamadas
}
const mandados = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => !clave.startsWith('GET')).map(({ clave, body }) => [clave, body])
const grupo = (nombre: string) => within(screen.getByRole('region', { name: nombre }))

it('muestra las piezas del vehículo en sus grupos; entero, todas están sueltas y dice dónde está', async () => {
  abrir({ [PIEZAS]: ok(vehiculoEntero) }, 'stock.consultar')
  expect(await screen.findByRole('heading', { name: 'RP 99001' })).toBeInTheDocument()
  expect(screen.getByText('Vehículo entero · Zona A · Sector 3')).toBeInTheDocument()
  expect(grupo('Sueltas').getAllByRole('listitem')).toHaveLength(3)
  expect(grupo('Sueltas').getByRole('link', { name: 'Motor semiarmado' })).toHaveAttribute(
    'href',
    '/stock/piezas/pieza-motor',
  )
  expect(grupo('Chasis').getByText('No hay piezas en este grupo.')).toBeInTheDocument()
  expect(grupo('Cabina').getByText('No hay piezas en este grupo.')).toBeInTheDocument()
  // Partirlo es trabajo del depósito.
  expect(screen.queryByRole('button', { name: 'Partir el vehículo' })).toBeNull()
})

it('el depósito lo parte tildando las piezas que quedan en la cabina; el resto queda en el chasis', async () => {
  let partido = false
  const llamadas = abrir(
    {
      [PIEZAS]: () => ok(partido ? vehiculoPartido : vehiculoEntero)(),
      'POST /stock/vehiculos/caso-1/particion': () => {
        partido = true
        return ok(
          vehiculoPartido,
          'El vehículo quedó partido en chasis y cabina: las dos partes conservan su RP y cada una se ubica aparte.',
        )()
      },
    },
    'stock.deposito',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Partir el vehículo' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Partir el vehículo' }))
  // Solo las que siguen puestas se reparten entre las partes.
  expect(ventana.getAllByRole('checkbox')).toHaveLength(2)
  await userEvent.click(ventana.getByRole('checkbox', { name: 'Puerta delantera izquierda' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Partir el vehículo' }))

  expect(await screen.findByText(/quedó partido en chasis y cabina/)).toBeVisible()
  expect(mandados(llamadas)).toEqual([
    ['POST /stock/vehiculos/caso-1/particion', { piezas_de_cabina: ['pieza-puerta'] }],
  ])
  const partes = within(screen.getByRole('list', { name: 'Partes del vehículo' }))
  expect(
    within(partes.getByRole('listitem', { name: 'Chasis' })).getByText('Sin ubicar'),
  ).toBeVisible()
  expect(
    within(partes.getByRole('listitem', { name: 'Cabina' })).getByText('Zona B · Sector 1'),
  ).toBeVisible()
  expect(grupo('Chasis').getByRole('link', { name: 'Motor semiarmado' })).toBeInTheDocument()
  expect(grupo('Cabina').getByText(/Cabina · Zona B · Sector 1/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Partir el vehículo' })).toBeNull()
})

it('si el tipo de vehículo no separa la cabina, no ofrece tildar piezas ni muestra ese grupo', async () => {
  const sinCabina = {
    ...vehiculoEntero,
    lleva_cabina: false,
    grupos: { ...vehiculoEntero.grupos, cabina: null },
  }
  const llamadas = abrir(
    {
      [PIEZAS]: ok(sinCabina),
      'POST /stock/vehiculos/caso-1/particion': () =>
        jsonResponse(422, {
          message: 'Ese vehículo todavía no se recibió en el predio.',
          errors: { regla: 'vehiculo_sin_recibir' },
        }),
    },
    'stock.deposito',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Partir el vehículo' }))
  expect(screen.queryByRole('region', { name: 'Cabina' })).toBeNull()
  const ventana = within(screen.getByRole('dialog', { name: 'Partir el vehículo' }))
  expect(ventana.getByText(/no separa la cabina/)).toBeInTheDocument()
  expect(ventana.queryByRole('checkbox')).toBeNull()
  await userEvent.click(ventana.getByRole('button', { name: 'Partir el vehículo' }))
  // El motivo lo dice el servidor.
  expect(await ventana.findByRole('alert')).toHaveTextContent(
    'Ese vehículo todavía no se recibió en el predio.',
  )
  expect(mandados(llamadas)).toEqual([
    ['POST /stock/vehiculos/caso-1/particion', { piezas_de_cabina: [] }],
  ])
})

it('ubica cada parte en un sector del predio o en un lugar del depósito', async () => {
  const llamadas = abrir(
    {
      [PIEZAS]: ok(vehiculoPartido),
      'GET /predio/lugares-libres': ok([
        {
          uuid: 'predio-1',
          nombre: 'Predio Ruta',
          sectores: [
            { uuid: 'sector-1', etiqueta: 'A-3', es_provisorio: false, libres: 2, lleno: false },
          ],
        },
      ]),
      'GET /stock/depositos': ok([depositoDePrueba]),
      'POST /stock/estructuras/parte-chasis/ubicacion': ok(
        { ...chasisDePrueba, ubicacion: 'Predio Ruta · A-3' },
        'Chasis: quedó en Predio Ruta · A-3.',
      ),
    },
    'stock.deposito',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Ubicar chasis' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Ubicar: Chasis del RP 99001' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByRole('alert')).toHaveTextContent('Elegí dónde queda.')
  const donde = await ventana.findByLabelText('Dónde queda')
  expect(within(donde).getByRole('group', { name: 'Predio Ruta' })).toBeInTheDocument()
  expect(within(donde).getByRole('group', { name: depositoDePrueba.nombre })).toBeInTheDocument()
  await userEvent.selectOptions(donde, 'A-3')
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText('Chasis: quedó en Predio Ruta · A-3.')).toBeVisible()
  const [[clave, cuerpo]] = [mandados(llamadas)[0] ?? []]
  expect(clave).toBe('POST /stock/estructuras/parte-chasis/ubicacion')
  expect(cuerpo).toMatchObject({ sector: 'sector-1' })
  expect(cuerpo).toHaveProperty('uuid')
  expect(cuerpo).not.toHaveProperty('estanteria')
})

it('quien no ve el predio guarda la parte en un lugar del depósito', async () => {
  const llamadas = abrir(
    {
      [PIEZAS]: ok(vehiculoPartido),
      'GET /predio/lugares-libres': () => jsonResponse(403, { message: 'No.' }),
      'GET /stock/depositos': ok([depositoDePrueba]),
      'POST /stock/estructuras/parte-cabina/ubicacion': ok(
        { ...cabinaDePrueba, ubicacion: 'Centro · Estante 7', en_deposito: true },
        'Cabina: quedó en Centro · Estante 7.',
      ),
    },
    'stock.deposito',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Ubicar cabina' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Ubicar: Cabina del RP 99001' }))
  const donde = await ventana.findByLabelText('Dónde queda')
  await userEvent.selectOptions(
    donde,
    await within(donde).findByRole('option', { name: /Estante 7/ }),
  )
  expect(ventana.queryByRole('alert')).toBeNull()
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText('Cabina: quedó en Centro · Estante 7.')).toBeVisible()
  expect(mandados(llamadas)[0]?.[1]).toMatchObject({ estanteria: 'est-1' })
})

it('cambia una pieza de grupo: de la cabina al chasis', async () => {
  const llamadas = abrir(
    {
      [PIEZAS]: ok(vehiculoPartido),
      'PUT /stock/piezas/pieza-puerta/grupo': ok(
        { uuid: 'pieza-puerta', grupo: 'chasis' },
        'Quedó anotada en el chasis.',
      ),
    },
    'stock.deposito',
  )
  await userEvent.click(
    await screen.findByRole('button', { name: 'Pasar al chasis: Puerta delantera izquierda' }),
  )
  expect(await screen.findByText('Quedó anotada en el chasis.')).toBeVisible()
  expect(mandados(llamadas)).toEqual([
    ['PUT /stock/piezas/pieza-puerta/grupo', { grupo: 'chasis' }],
  ])
  // Vuelve a pedir los grupos: los arma el servidor.
  expect(llamadas.filter(({ clave }) => clave === PIEZAS)).toHaveLength(2)
  // Las sueltas no pasan a ninguna parte.
  expect(grupo('Sueltas').queryByRole('button')).toBeNull()
})

it('quien solo consulta ve las partes y los grupos sin poder cambiar nada', async () => {
  abrir({ [PIEZAS]: ok(vehiculoPartido) }, 'stock.consultar_todo')
  await screen.findByRole('list', { name: 'Partes del vehículo' })
  expect(screen.queryByRole('button')).toBeNull()
})

it('dice cuando el vehículo no existe', async () => {
  abrir({ [PIEZAS]: () => jsonResponse(404, { message: 'No existe.' }) }, 'stock.consultar')
  expect(await screen.findByRole('heading', { name: 'No lo encontramos' })).toBeInTheDocument()
})
