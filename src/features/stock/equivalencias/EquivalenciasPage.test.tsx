import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import { equivalenciaDePrueba, opcionesDePrueba } from './equivalenciaDePrueba'
import { EquivalenciasPage } from './EquivalenciasPage'

const base = {
  'GET /stock/equivalencias/opciones': ok(opcionesDePrueba),
  'GET /stock/equivalencias': pagina([equivalenciaDePrueba]),
}
const abrir = (
  respuestas: Record<string, (llamada: LlamadaApi) => Response> = {},
  ...permisos: Permission[]
) => {
  const llamadas = stubApi({ ...base, ...respuestas })
  const vista = renderWithProviders(<EquivalenciasPage />, {
    perfil: { ...perfilDePrueba, permisos },
  })
  return { llamadas, ...vista }
}
const enviados = (llamadas: readonly LlamadaApi[], metodo: string) =>
  llamadas.filter(({ clave }) => clave.startsWith(metodo)).map(({ clave, body }) => [clave, body])

it('quien consulta el stock ve la tabla: el código, la pieza y a qué modelos y años les sirve, sin poder cambiarla', async () => {
  abrir({}, 'stock.consultar')
  const fila = within(await screen.findByRole('row', { name: /EQ-CAPOT/ }))
  expect(fila.getByText('Capot')).toBeInTheDocument()
  expect(fila.getByText('Mismo capot, cambia la traba')).toBeInTheDocument()
  expect(fila.getByText(/Volkswagen Amarok · 2010 a 2016/)).toBeInTheDocument()
  expect(fila.getByText(/Volkswagen Saveiro · 2014/)).toBeInTheDocument()
  expect(fila.getByText('Solo cabina simple')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Agregar un código' })).toBeNull()
  expect(screen.queryByRole('button', { name: /Editar/ })).toBeNull()
  expect(screen.queryByRole('button', { name: /Eliminar/ })).toBeNull()
})

it('busca por código, pieza o modelo: lo filtra el servidor', async () => {
  const { llamadas } = abrir({}, 'stock.consultar')
  await screen.findByRole('table', { name: 'Códigos de equivalencia' })
  const buscador = within(screen.getByRole('search'))
  await userEvent.type(buscador.getByLabelText('Código'), ' EQ ')
  await userEvent.selectOptions(buscador.getByLabelText('Pieza'), 'Capot')
  await userEvent.selectOptions(buscador.getByLabelText('Modelo'), 'Saveiro')
  await userEvent.click(buscador.getByRole('button', { name: 'Buscar' }))
  await screen.findByRole('table', { name: 'Códigos de equivalencia' })
  const listas = llamadas.filter(({ clave }) => clave === 'GET /stock/equivalencias')
  expect(listas.map(({ query }) => `${query}`)).toEqual([
    'page=1',
    'buscar=EQ&pieza_catalogo_id=1&modelo_id=23&page=1',
  ])
})

it('quien arma la tabla agrega un código con sus modelos y su rango de años', async () => {
  const { llamadas } = abrir(
    {
      'POST /stock/equivalencias': () =>
        jsonResponse(201, {
          data: equivalenciaDePrueba,
          message: 'Se agregó el código de equivalencia.',
        }),
    },
    'stock.equivalencias',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Agregar un código' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Nuevo código de equivalencia' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByText('Escribí el código de equivalencia.')).toBeInTheDocument()
  expect(ventana.getByText('Elegí la pieza del catálogo.')).toBeInTheDocument()
  expect(ventana.getByText('Elegí el modelo.')).toBeInTheDocument()
  expect(ventana.getAllByText('Poné el año con cuatro números.')).toHaveLength(2)
  expect(enviados(llamadas, 'POST')).toEqual([])

  await userEvent.type(ventana.getByLabelText('Código'), 'EQ-OPTICA')
  await userEvent.selectOptions(ventana.getByLabelText('Pieza'), 'Óptica delantera izquierda')
  const primero = within(ventana.getByRole('group', { name: 'Modelo 1' }))
  await userEvent.selectOptions(primero.getByLabelText('Modelo'), 'Amarok')
  await userEvent.type(primero.getByLabelText('Desde el año'), '2010')
  await userEvent.type(primero.getByLabelText('Hasta el año'), '2016')
  await userEvent.click(ventana.getByRole('button', { name: 'Sumar otro modelo' }))
  const segundo = within(ventana.getByRole('group', { name: 'Modelo 2' }))
  await userEvent.selectOptions(segundo.getByLabelText('Modelo'), 'Modelo Uno')
  await userEvent.type(segundo.getByLabelText('Desde el año'), '2012')
  await userEvent.type(segundo.getByLabelText('Hasta el año'), '2012')
  await userEvent.type(segundo.getByLabelText('Nota (opcional)'), 'Con ficha de 3 pines')
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))

  expect(await screen.findByText('Se agregó el código de equivalencia.')).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  const altas = llamadas.filter(({ clave }) => clave === 'POST /stock/equivalencias')
  expect(altas).toHaveLength(1)
  expect(altas[0]?.body).toHaveProperty('uuid')
  expect(altas[0]?.body).toMatchObject({
    codigo: 'EQ-OPTICA',
    pieza_catalogo_id: 2,
    descripcion: null,
    modelos: [
      { modelo_id: 22, anio_desde: 2010, anio_hasta: 2016, nota: null },
      { modelo_id: 30, anio_desde: 2012, anio_hasta: 2012, nota: 'Con ficha de 3 pines' },
    ],
  })
})

it('edita un código (la lista de modelos se manda entera) y lo que el servidor rechaza se dice en su campo', async () => {
  const invertido = 'El año «desde» no puede ser mayor que el «hasta».'
  let intento = 0
  const { llamadas } = abrir(
    {
      'PUT /stock/equivalencias/equivalencia-1': () => {
        intento += 1
        return intento === 1
          ? jsonResponse(422, {
              message: invertido,
              errors: { 'modelos.0.anio_desde': [invertido] },
            })
          : intento === 2
            ? jsonResponse(422, {
                message: 'Ya hay un código con ese nombre.',
                errors: { regla: 'codigo_repetido' },
              })
            : jsonResponse(200, {
                data: equivalenciaDePrueba,
                message: 'Se guardó el código de equivalencia.',
              })
      },
    },
    'stock.equivalencias',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Editar el código EQ-CAPOT' }))
  const ventana = within(screen.getByRole('dialog', { name: 'Editar el código EQ-CAPOT' }))
  expect(ventana.getByLabelText('Código')).toHaveValue('EQ-CAPOT')
  expect(ventana.getByLabelText('Pieza')).toHaveValue('1')
  await userEvent.click(ventana.getByRole('button', { name: 'Sacar el modelo 2' }))
  const primero = within(ventana.getByRole('group', { name: 'Modelo 1' }))
  await userEvent.clear(primero.getByLabelText('Desde el año'))
  await userEvent.type(primero.getByLabelText('Desde el año'), '2018')
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await primero.findByText(invertido)).toBeInTheDocument()
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByText('Ya hay un código con ese nombre.')).toBeInTheDocument()
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText('Se guardó el código de equivalencia.')).toBeVisible()
  expect(enviados(llamadas, 'PUT').at(-1)).toEqual([
    'PUT /stock/equivalencias/equivalencia-1',
    {
      codigo: 'EQ-CAPOT',
      pieza_catalogo_id: 1,
      descripcion: 'Mismo capot, cambia la traba',
      modelos: [{ modelo_id: 22, anio_desde: 2018, anio_hasta: 2016, nota: null }],
    },
  ])
})

it('elimina un código después de confirmarlo', async () => {
  const { llamadas } = abrir(
    {
      'DELETE /stock/equivalencias/equivalencia-1': ok(
        { uuid: 'equivalencia-1' },
        'Se eliminó el código de equivalencia.',
      ),
    },
    'stock.equivalencias',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Eliminar el código EQ-CAPOT' }))
  expect(enviados(llamadas, 'DELETE')).toEqual([])
  const ventana = within(screen.getByRole('dialog', { name: 'Eliminar el código EQ-CAPOT' }))
  await userEvent.click(ventana.getByRole('button', { name: 'Eliminar el código' }))
  expect(await screen.findByText('Se eliminó el código de equivalencia.')).toBeVisible()
  expect(enviados(llamadas, 'DELETE')).toHaveLength(1)
})

it('dice cuando no hay códigos, cuando falla y cuando el servidor no lo permite', async () => {
  const vacio = abrir({ 'GET /stock/equivalencias': pagina([]) }, 'stock.equivalencias')
  expect(await screen.findByText('Todavía no hay códigos de equivalencia')).toBeInTheDocument()
  vacio.unmount()
  const roto = abrir(
    { 'GET /stock/equivalencias': () => jsonResponse(500, { message: 'Se cayó.' }) },
    'stock.consultar',
  )
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  roto.unmount()
  abrir(
    { 'GET /stock/equivalencias/opciones': () => jsonResponse(403, { message: 'No.' }) },
    'stock.consultar',
  )
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
