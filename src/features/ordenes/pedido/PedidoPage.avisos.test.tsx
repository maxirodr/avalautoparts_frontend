import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse } from '@/test/renderWithProviders'
import { ok } from '@/test/stubApi'
import { consultaDePrueba, ordenDePrueba } from '../ordenesDePrueba'
import { abrir, enviar, mandado, pedida } from './abrirElPedido'
import { capotParaPedir, opcionesDePrueba, stockExistenteDePrueba } from './pedidoDePrueba'

it('si ya hay una igual o equivalente en el depósito, muestra cuál y dónde y deja seguir igual', async () => {
  const capot = { ...capotParaPedir, stock_existente: stockExistenteDePrueba }
  const { llamadas } = abrir({
    'GET /ordenes/pedido/opciones': ok({ ...opcionesDePrueba, piezas: [capot] }),
    ...pedida({ aviso_stock_omitido: true }),
  })
  const aviso = within(await screen.findByRole('status', { name: 'Ya hay en el depósito' }))
  expect(aviso.getByText('Ya hay 2 piezas iguales o equivalentes en el depósito.')).toBeVisible()
  expect(aviso.getByRole('link', { name: 'RP 99010 · Volkswagen Amarok 2016' })).toHaveAttribute(
    'href',
    '/stock/piezas/pieza-guardada-1',
  )
  expect(aviso.getByText('Ruta · Estante 7')).toBeVisible()
  expect(aviso.getByText('Oblea ZZ00000021')).toBeVisible()
  expect(aviso.getByText('Igual')).toBeVisible()
  expect(aviso.getByText('Centro · Al fondo')).toBeVisible()
  expect(aviso.getByText('Equivalente · código EQ-CAPOT')).toBeVisible()
  // Avisa, no bloquea: el botón dice lo que se decide.
  expect(screen.queryByRole('button', { name: 'Enviar la orden al predio' })).toBeNull()
  await userEvent.click(
    screen.getByRole('button', { name: 'Seguir igual: enviar la orden al predio' }),
  )
  const hecho = within(await screen.findByRole('region', { name: 'Pedido cargado' }))
  expect(hecho.getByText(/Se pidió con el aviso de stock existente a la vista/)).toBeVisible()
  expect(mandado(llamadas, 'POST /ordenes')).toMatchObject({ seguir_igual: true })
})

it('el rechazo «ya hay en el depósito» del servidor se trata como el aviso: se muestra y se reenvía con seguir igual', async () => {
  const motivo =
    'Ya hay una pieza igual o equivalente en el depósito. Si la querés mandar a desarmar igual, confirmalo con «Seguir igual».'
  let avisado = false
  const { llamadas } = abrir({
    'GET /ordenes/pedido/opciones': () =>
      ok({
        ...opcionesDePrueba,
        piezas: [{ ...capotParaPedir, stock_existente: avisado ? stockExistenteDePrueba : null }],
      })(),
    'POST /ordenes': ({ body }) => {
      if (JSON.stringify(body).includes('"seguir_igual":true')) {
        return jsonResponse(201, { data: ordenDePrueba, message: 'Pedido enviado al predio.' })
      }
      avisado = true
      return jsonResponse(422, { message: motivo, errors: { regla: 'stock_existente' } })
    },
  })
  await screen.findByRole('group', { name: 'Sobre esta pieza' })
  expect(screen.queryByRole('status', { name: 'Ya hay en el depósito' })).toBeNull()
  await enviar()
  const aviso = within(await screen.findByRole('status', { name: 'Ya hay en el depósito' }))
  expect(aviso.getByText(motivo)).toBeVisible()
  // No es un error del formulario: es el aviso, con lo que hay.
  expect(screen.queryByRole('alert')).toBeNull()
  expect(await aviso.findByText('Ruta · Estante 7')).toBeVisible()
  await userEvent.click(
    screen.getByRole('button', { name: 'Seguir igual: enviar la orden al predio' }),
  )
  expect(await screen.findByText('Pedido enviado al predio.')).toBeVisible()
  const pedidos = llamadas.filter(({ clave }) => clave === 'POST /ordenes')
  expect(pedidos.map(({ body }) => body)).toMatchObject([
    { seguir_igual: false },
    { seguir_igual: true },
  ])
})

it('lo que puede cada uno lo dice el servidor: quien solo consulta lanza la consulta y no ve el pedido, y al revés', async () => {
  const soloConsulta = { ...opcionesDePrueba, puede: { consultar: true, pedir: false } }
  const consulta = abrir(
    {
      'GET /ordenes/pedido/opciones': ok(soloConsulta),
      'POST /ordenes/consultas': () => jsonResponse(201, { data: consultaDePrueba, message: 'Ok' }),
    },
    undefined,
    ['ordenes.consultar'],
  )
  expect(await screen.findByRole('heading', { name: 'Consultar al buscador' })).toBeVisible()
  expect(screen.getByLabelText('Pieza por la que consultás')).toHaveValue('pieza-2')
  expect(screen.queryByRole('button', { name: 'Enviar la orden al predio' })).toBeNull()
  expect(screen.queryByLabelText('Nota para el desarmador (opcional)')).toBeNull()
  expect(screen.queryByRole('checkbox', { name: 'Cliente esperando' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Consultar al buscador' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Consultar al buscador' }))
  await userEvent.type(ventana.getByLabelText('Tu consulta'), '¿Está sano?')
  await userEvent.click(ventana.getByRole('button', { name: 'Enviar la consulta' }))
  expect(await screen.findByText('El hilo')).toBeInTheDocument()
  expect(mandado(consulta.llamadas, 'POST /ordenes/consultas')).toMatchObject({
    pieza_uuid: 'pieza-2',
    texto: '¿Está sano?',
  })
  consulta.unmount()
  abrir(
    {
      'GET /ordenes/pedido/opciones': ok({
        ...opcionesDePrueba,
        puede: { consultar: false, pedir: true },
      }),
    },
    undefined,
    ['ordenes.crear'],
  )
  await screen.findByRole('button', { name: 'Enviar la orden al predio' })
  expect(screen.queryByRole('button', { name: 'Consultar al buscador' })).not.toBeInTheDocument()
})
