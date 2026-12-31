import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import { depositoDePrueba } from '../deposito/depositoDePrueba'
import {
  faltanteDePrueba,
  faltantePorRechazo,
  faltanteResuelto,
  resumenDePrueba,
} from './faltanteDePrueba'
import { FaltantesPage } from './FaltantesPage'

const con = (...permisos: Permission[]) => ({ ...perfilDePrueba, permisos })
const base = {
  'GET /stock/faltantes/resumen': ok(resumenDePrueba),
  'GET /stock/faltantes': ({ query }: LlamadaApi) =>
    pagina(
      query.get('estado') === 'resueltos'
        ? [faltanteResuelto]
        : [faltanteDePrueba, faltantePorRechazo],
    )(),
  'GET /stock/depositos': ok([depositoDePrueba]),
}
const posts = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => clave.startsWith('POST'))
const item = (name: string) => within(screen.getByRole('listitem', { name }))

it('muestra el resumen y cada diferencia con su motivo, quién la cargó y su foto', async () => {
  stubApi(base)
  renderWithProviders(<FaltantesPage />, { perfil: con('stock.resolver_faltante') })
  const resumen = within(await screen.findByLabelText('Resumen del control'))
  expect(resumen.getByText('en los últimos 30 días')).toBeInTheDocument()
  expect(
    resumen.getAllByRole('definition').map(({ textContent }) => textContent.charAt(0)),
  ).toEqual(['3', '1', '1', '2'])

  const cremallera = item('Cremallera de dirección')
  expect(cremallera.getByText('Centro · Estante 7')).toBeInTheDocument()
  expect(cremallera.getByText('«No está en ese estante»')).toBeInTheDocument()
  expect(cremallera.getByText(/Buscadora de Prueba · .* · La buscaron y no estaba/)).toBeVisible()
  expect(cremallera.getByRole('link', { name: 'Ver la foto' })).toHaveAttribute(
    'href',
    '/api/v1/archivos/foto-1',
  )
  // El que nace del rechazo de una orden espera la aprobación: acá no se resuelve.
  const espejo = item('Espejo exterior izquierdo')
  expect(espejo.getByText('Esperando aprobación')).toBeInTheDocument()
  expect(espejo.queryByRole('button', { name: 'Resolver' })).not.toBeInTheDocument()
  expect(espejo.queryByRole('link', { name: /Aprobar el ajuste/ })).not.toBeInTheDocument()
})

it('quien puede aprobar el ajuste de un rechazo llega desde la fila al pedido de autorización', async () => {
  const conPedido = {
    ...faltantePorRechazo,
    autorizacion_uuid: 'autorizacion-1',
    puede_resolver_ajuste: true,
  }
  stubApi({ ...base, 'GET /stock/faltantes': pagina([conPedido]) })
  renderWithProviders(<FaltantesPage />, { perfil: con('stock.consultar_todo') })
  expect(
    await screen.findByRole('link', { name: 'Aprobar el ajuste o rechazarlo' }),
  ).toHaveAttribute('href', '/autorizaciones/autorizacion-1')
})

it('corregir la ubicación pide la estantería y manda lo que se eligió', async () => {
  const llamadas = stubApi({
    ...base,
    'POST /stock/faltantes/faltante-1/resolucion': ok(
      { uuid: 'faltante-1', estado: 'resuelto', resolucion: 'ubicacion_corregida' },
      'Ubicación corregida.',
    ),
  })
  renderWithProviders(<FaltantesPage />, { perfil: con('stock.resolver_faltante') })
  await userEvent.click(await screen.findByRole('button', { name: 'Resolver' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Resolver la diferencia' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByText('Elegí qué se hizo.')).toBeInTheDocument()
  await userEvent.selectOptions(
    ventana.getByLabelText('Qué se hizo'),
    'Estaba en otro lugar: corregir la ubicación',
  )
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByText('Elegí la estantería donde está la pieza.')).toBeVisible()
  expect(posts(llamadas)).toEqual([])
  await userEvent.selectOptions(
    await ventana.findByLabelText('Dónde está la pieza'),
    await ventana.findByRole('option', { name: 'Al fondo' }),
  )
  await userEvent.type(ventana.getByLabelText('Nota (opcional)'), 'Estaba al fondo')
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))

  expect(await screen.findByText('Ubicación corregida.')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(posts(llamadas).map(({ body }) => body)).toEqual([
    { resolucion: 'ubicacion_corregida', estanteria: 'est-2', nota: 'Estaba al fondo' },
  ])
})

it('dar de baja no pide estantería, y lo que el servidor no deja se dice con su motivo', async () => {
  const motivo = 'Otra persona ya resolvió esta diferencia.'
  const llamadas = stubApi({
    ...base,
    'POST /stock/faltantes/faltante-1/resolucion': () =>
      jsonResponse(422, { message: motivo, errors: { regla: 'faltante_ya_resuelto' } }),
  })
  renderWithProviders(<FaltantesPage />, { perfil: con('stock.resolver_faltante') })
  await userEvent.click(await screen.findByRole('button', { name: 'Resolver' }))
  const ventana = within(screen.getByRole('dialog'))
  await userEvent.selectOptions(
    ventana.getByLabelText('Qué se hizo'),
    'No está: dar de baja del stock',
  )
  expect(ventana.queryByLabelText('Dónde está la pieza')).not.toBeInTheDocument()
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByText(motivo)).toBeInTheDocument()
  expect(posts(llamadas).map(({ body }) => body)).toEqual([
    { resolucion: 'baja', estanteria: null, nota: null },
  ])
})

it('las resueltas dicen qué se hizo, quién y con qué nota', async () => {
  const llamadas = stubApi(base)
  renderWithProviders(<FaltantesPage />, { perfil: con('stock.resolver_faltante') })
  await userEvent.click(await screen.findByRole('tab', { name: 'Resueltos' }))
  const paragolpes = within(await screen.findByRole('listitem', { name: 'Paragolpes trasero' }))
  expect(paragolpes.getByText('Ubicación corregida')).toBeInTheDocument()
  expect(
    paragolpes.getByText(/Supervisora de Prueba · .* · Estaba en el estante de al lado/),
  ).toBeVisible()
  expect(paragolpes.getByText(/No llegó con su remito interno/)).toBeInTheDocument()
  expect(paragolpes.queryByRole('button', { name: 'Resolver' })).not.toBeInTheDocument()
  expect(
    llamadas.filter(({ clave }) => clave === 'GET /stock/faltantes').map(({ query }) => `${query}`),
  ).toEqual(['estado=abiertos&page=1', 'estado=resueltos&page=1'])
})

it('quien solo mira ve las diferencias sin el botón para resolverlas', async () => {
  stubApi(base)
  renderWithProviders(<FaltantesPage />, { perfil: con('stock.consultar_todo') })
  await screen.findByRole('listitem', { name: 'Cremallera de dirección' })
  expect(screen.queryByRole('button', { name: 'Resolver' })).not.toBeInTheDocument()
})

it('dice cuando no hay diferencias, cuando falla y cuando el servidor no lo permite', async () => {
  stubApi({ ...base, 'GET /stock/faltantes': pagina([]) })
  const vacio = renderWithProviders(<FaltantesPage />, { perfil: con('stock.resolver_faltante') })
  expect(await screen.findByText('No hay diferencias por resolver')).toBeInTheDocument()
  vacio.unmount()

  stubApi({ ...base, 'GET /stock/faltantes': () => jsonResponse(500, { message: 'Se cayó.' }) })
  const roto = renderWithProviders(<FaltantesPage />, { perfil: con('stock.resolver_faltante') })
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  roto.unmount()

  stubApi({
    'GET /stock/faltantes/resumen': () => jsonResponse(403, { message: 'No.' }),
    'GET /stock/faltantes': () => jsonResponse(403, { message: 'No.' }),
  })
  renderWithProviders(<FaltantesPage />, { perfil: con('stock.resolver_faltante') })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
