import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import type { Pieza } from '../api/stockApi'
import { fichaDePrueba, opcionesDePrueba, piezaDePrueba } from '../mostrador/stockDePrueba'
import { MostradorPage } from './MostradorPage'
import { PiezaPage } from './PiezaPage'

function abrir(piezas: Pieza[] = [piezaDePrueba], entry = '/') {
  const llamadas = stubApi({
    'GET /stock/mostrador/opciones': ok(opcionesDePrueba),
    'GET /stock/mostrador': pagina(piezas),
  })
  const vista = renderWithProviders(<MostradorPage />, { perfil: perfilDePrueba, entry })
  return {
    ...vista,
    ultima: () => llamadas.findLast(({ clave }) => clave === 'GET /stock/mostrador'),
  }
}
const buscar = async (texto: string) => {
  await userEvent.type(await screen.findByLabelText('¿Qué buscan?'), `${texto}{Enter}`)
}

it('responde «¿lo tenés?» escribiendo de corrido: qué es, de qué vehículo, dónde y en qué estado', async () => {
  const { ultima, router } = abrir()
  await buscar('puerta delantera izquierda amarok 2016')

  const tabla = await screen.findByRole('table', { name: 'Piezas' })
  expect(within(tabla).getByRole('link', { name: piezaDePrueba.nombre })).toHaveAttribute(
    'href',
    '/stock/piezas/pieza-1',
  )
  expect(within(tabla).getByText('RP 99001')).toBeInTheDocument()
  expect(within(tabla).getByText('Parque Industrial · D-2')).toBeInTheDocument()
  expect(within(tabla).getByText('A confirmar')).toBeInTheDocument()
  expect(within(tabla).getByText('Pendiente de habilitación')).toBeInTheDocument()
  expect(Object.fromEntries(ultima()?.query ?? [])).toMatchObject({
    pieza_catalogo_id: '1',
    modelo_id: '22',
    anio: '2016',
  })
  // Al volver de la ficha la búsqueda sigue: está en la dirección.
  expect(router.state.location.search).toContain('modelo_id=22')
})

it('no pide nada hasta que se busca algo', async () => {
  const { ultima } = abrir()
  await screen.findByLabelText('¿Qué buscan?')
  expect(ultima()).toBeUndefined()
})

it('con más de una pieza posible pregunta cuál', async () => {
  const { ultima } = abrir()
  await buscar('puerta amarok')
  expect(ultima()).toBeUndefined()
  await userEvent.click(screen.getByRole('button', { name: 'Puerta delantera derecha' }))
  await screen.findByRole('table')
  expect(ultima()?.query.get('pieza_catalogo_id')).toBe('2')
  expect(ultima()?.query.get('modelo_id')).toBe('22')
})

it('lo que no se reconoce se dice, en lugar de mostrar otra cosa', async () => {
  const { ultima } = abrir()
  await buscar('turbina amarok')
  expect(screen.getByText(/ninguna pieza que se llame «turbina»/)).toBeInTheDocument()
  expect(ultima()).toBeUndefined()
})

it('busca por cada dato, y sin resultados lo dice', async () => {
  const { ultima } = abrir([])
  await userEvent.click(await screen.findByText('Buscar por cada dato'))
  await userEvent.selectOptions(screen.getByLabelText('Ubicación'), 'Parque Industrial')
  await userEvent.selectOptions(screen.getByLabelText('Combustible'), 'Diésel')
  await userEvent.click(screen.getByRole('button', { name: 'Buscar con estos datos' }))
  expect(await screen.findByText('No está en el stock')).toBeInTheDocument()
  expect(Object.fromEntries(ultima()?.query ?? [])).toMatchObject({
    ubicacion_id: '5',
    combustible: 'Diésel',
  })
})

// El backend corta en 120 pedidos por minuto por persona: una atención típica tiene que quedar muy lejos.
it('una atención típica hace un pedido por búsqueda: escribir no pide nada, y la ficha se abre con uno', async () => {
  const llamadas = stubApi({
    'GET /stock/mostrador/opciones': ok(opcionesDePrueba),
    'GET /stock/mostrador': pagina([piezaDePrueba]),
    'GET /stock/piezas/pieza-1': ok(fichaDePrueba),
  })
  renderWithProviders(<MostradorPage />, {
    perfil: perfilDePrueba,
    otherRoutes: { '/stock/piezas/:pieza': <PiezaPage /> },
  })
  const cuantas = (clave: string) => llamadas.filter((una) => una.clave === clave).length
  const campo = await screen.findByLabelText('¿Qué buscan?')

  await userEvent.type(campo, 'puerta delantera izquierda amarok 2016')
  expect(cuantas('GET /stock/mostrador')).toBe(0)
  await userEvent.keyboard('{Enter}')
  await screen.findByRole('table', { name: 'Piezas' })
  await userEvent.clear(campo)
  await userEvent.type(campo, 'puerta delantera izquierda amarok 2017{Enter}')
  await screen.findByRole('table', { name: 'Piezas' })
  await userEvent.click(screen.getByRole('link', { name: piezaDePrueba.nombre }))
  await screen.findByText('AB00000001')

  expect(cuantas('GET /stock/mostrador')).toBe(2)
  expect(cuantas('GET /stock/mostrador/opciones')).toBe(1)
  expect(cuantas('GET /stock/piezas/pieza-1')).toBe(1)
  expect(llamadas).toHaveLength(4)
})

it('una búsqueda nueva corta la anterior que todavía no volvió', async () => {
  stubApi({
    'GET /stock/mostrador/opciones': ok(opcionesDePrueba),
    'GET /stock/mostrador': pagina([piezaDePrueba]),
  })
  const responder = vi.mocked(fetch)
  const cortadas: boolean[] = []
  vi.stubGlobal('fetch', (input: string, init?: RequestInit) => {
    if (!input.includes('/stock/mostrador?')) return responder(input, init)
    const signal = init?.signal
    if (cortadas.length > 0) return responder(input, init)
    cortadas.push(false)
    return new Promise<Response>((_, rechazar) => {
      signal?.addEventListener('abort', () => {
        cortadas[0] = true
        rechazar(new DOMException('cortada', 'AbortError'))
      })
    })
  })
  renderWithProviders(<MostradorPage />, { perfil: perfilDePrueba })
  const campo = await screen.findByLabelText('¿Qué buscan?')

  await userEvent.type(campo, 'puerta delantera izquierda amarok 2016{Enter}')
  await userEvent.clear(campo)
  await userEvent.type(campo, 'puerta delantera izquierda amarok 2017{Enter}')

  expect(await screen.findByRole('table', { name: 'Piezas' })).toBeInTheDocument()
  expect(cortadas).toEqual([true])
})
