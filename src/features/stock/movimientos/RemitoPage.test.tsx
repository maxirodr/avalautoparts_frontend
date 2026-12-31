import type { Permission } from '@/app/permissions/permission'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { otraPiezaDePrueba } from '../deposito/depositoDePrueba'
import { RemitoPage } from './RemitoPage'
import { remitoDePrueba, remitoDespachado } from './remitoDePrueba'

const abrir = (...permisos: Permission[]) =>
  renderWithProviders(<RemitoPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/stock/movimientos/:remito',
    entry: '/stock/movimientos/rem-1',
    otherRoutes: { '/stock/movimientos': <p>La lista de remitos</p> },
  })
const cambios = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => !clave.startsWith('GET'))
const boton = (name: string) => screen.getByRole('button', { name })

it('al despacharlo toma su número: se imprime y ya no se le cambian las piezas', async () => {
  const mensaje = 'Remito RI-0007 generado: las piezas salieron.'
  const llamadas = stubApi({
    'GET /stock/remitos/rem-1': ok(remitoDePrueba),
    'POST /stock/remitos/rem-1/despacho': ok(remitoDespachado, mensaje),
  })
  abrir('stock.mover')
  expect(await screen.findByRole('heading', { name: 'Remito en preparación' })).toBeVisible()
  expect(screen.getByText('2 (1 con documentación · 1 sin documentación)')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Imprimir el remito' })).not.toBeInTheDocument()
  await userEvent.click(boton('Despachar y generar el remito'))
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Despachar' }),
  )

  expect(await screen.findByText(mensaje)).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Remito interno RI-0007' })).toBeVisible()
  expect(boton('Imprimir el remito')).toBeEnabled()
  expect(screen.queryByRole('button', { name: 'Cambiar las piezas' })).not.toBeInTheDocument()
  expect(cambios(llamadas).map(({ clave }) => clave)).toEqual([
    'POST /stock/remitos/rem-1/despacho',
  ])
})

it('en preparación se le cambian las piezas mandando la lista entera', async () => {
  const capot = { ...otraPiezaDePrueba, uuid: 'pieza-3' }
  const llamadas = stubApi({
    'GET /stock/remitos/rem-1': ok(remitoDePrueba),
    'GET /stock/remitos/piezas-para-mover': ok([capot]),
    'PUT /stock/remitos/rem-1/piezas': ok(remitoDePrueba, 'Piezas del remito actualizadas.'),
  })
  abrir('stock.mover')
  await userEvent.click(await screen.findByRole('button', { name: 'Cambiar las piezas' }))
  await userEvent.click(await screen.findByLabelText('Marcar Capot'))
  await userEvent.click(screen.getByLabelText('Marcar Butaca delantera izquierda'))
  await userEvent.click(boton('Guardar las piezas'))
  expect(await screen.findByText('Piezas del remito actualizadas.')).toBeInTheDocument()
  expect(cambios(llamadas).map(({ body }) => body)).toEqual([{ piezas: ['pieza-1', 'pieza-3'] }])
})

it('descartarlo pregunta antes, y vuelve a la lista con lo que contestó el servidor', async () => {
  const llamadas = stubApi({
    'GET /stock/remitos/rem-1': ok(remitoDePrueba),
    'DELETE /stock/remitos/rem-1': ok({ uuid: 'rem-1' }, 'Remito descartado.'),
  })
  abrir('stock.mover')
  await userEvent.click(await screen.findByRole('button', { name: 'Descartar el remito' }))
  expect(cambios(llamadas)).toEqual([])
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Descartar' }),
  )
  expect(await screen.findByText('La lista de remitos')).toBeInTheDocument()
})

it('en destino se confirma pieza por pieza y la que no llegó pide el motivo', async () => {
  const recibido = {
    ...remitoDespachado,
    estado: 'con_diferencias',
    recibe: 'Vendedora de Prueba',
    recibido_at: '2026-10-06T16:00:00-03:00',
    lineas: [
      { ...remitoDespachado.lineas[0], recibida: true },
      { ...remitoDespachado.lineas[1], recibida: false, diferencia_motivo: 'No vino en la caja' },
    ],
  }
  const llamadas = stubApi({
    'GET /stock/remitos/rem-1': ok(remitoDespachado),
    'POST /stock/remitos/rem-1/recepcion': ok(recibido, 'Recepción confirmada.'),
  })
  abrir('stock.recibir_movimiento')
  await userEvent.click(await screen.findByRole('button', { name: 'Confirmar la recepción' }))
  expect(screen.getAllByText('Decí si llegó o no llegó.')).toHaveLength(2)
  const optica = within(screen.getByRole('radiogroup', { name: /Óptica/ }))
  const butaca = within(screen.getByRole('radiogroup', { name: /Butaca/ }))
  await userEvent.click(optica.getByLabelText('Llegó'))
  await userEvent.click(butaca.getByLabelText('No llegó'))
  expect(screen.getByText('2 de 2 piezas confirmadas')).toBeInTheDocument()
  await userEvent.click(boton('Confirmar la recepción'))
  expect(screen.getByText('Contá qué pasó con la pieza que no llegó.')).toBeInTheDocument()
  expect(cambios(llamadas)).toEqual([])
  await userEvent.type(screen.getByLabelText('Qué pasó con la pieza'), 'No vino en la caja')
  await userEvent.click(boton('Confirmar la recepción'))

  expect(await screen.findByText('Recepción confirmada.')).toBeInTheDocument()
  expect(screen.getByText('Recibido con diferencias')).toBeInTheDocument()
  expect(screen.getByText('No vino en la caja')).toBeInTheDocument()
  expect(cambios(llamadas).map(({ body }) => body)).toEqual([
    {
      lineas: [
        { pieza: 'pieza-1', llego: true },
        { pieza: 'pieza-2', llego: false, motivo: 'No vino en la caja' },
      ],
    },
  ])
})

it('lo que se va marcando al recibir queda guardado en el equipo', async () => {
  stubApi({ 'GET /stock/remitos/rem-1': ok(remitoDespachado) })
  const primera = abrir('stock.recibir_movimiento')
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar que llegaron todas' }))
  await waitFor(() => {
    expect(JSON.stringify(Object.entries(localStorage))).toContain('recepcion_de_remito:rem-1')
  })
  primera.unmount()

  abrir('stock.recibir_movimiento')
  expect(await screen.findByText('2 de 2 piezas confirmadas')).toBeInTheDocument()
})

it('quien solo mira ve el remito y sus piezas, sin nada para cambiar', async () => {
  stubApi({ 'GET /stock/remitos/rem-1': ok(remitoDespachado) })
  abrir('stock.consultar_todo')
  const piezas = within(await screen.findByRole('list', { name: 'Piezas del remito' }))
  expect(piezas.getByText('RP 99001 · sin documentación')).toBeInTheDocument()
  expect(piezas.getByText('Estado: Bueno')).toBeInTheDocument()
  expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Confirmar|Despachar|Descartar|Cambiar/ })).toBeNull()
})

it('lo que el servidor no deja se dice con su motivo, y lo que no existe también', async () => {
  const motivo =
    'Una de las piezas ya no está en el origen. Sacala del remito y volvé a despacharlo.'
  stubApi({
    'GET /stock/remitos/rem-1': ok(remitoDePrueba),
    'POST /stock/remitos/rem-1/despacho': () =>
      jsonResponse(422, { message: motivo, errors: { regla: 'pieza_no_esta_en_el_origen' } }),
  })
  const primera = abrir('stock.mover')
  await userEvent.click(
    await screen.findByRole('button', { name: 'Despachar y generar el remito' }),
  )
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Despachar' }),
  )
  expect(await screen.findByText(motivo)).toBeInTheDocument()
  primera.unmount()

  stubApi({ 'GET /stock/remitos/rem-1': () => jsonResponse(404, { message: 'No existe.' }) })
  abrir('stock.mover')
  expect(await screen.findByText('No lo encontramos')).toBeInTheDocument()
})
