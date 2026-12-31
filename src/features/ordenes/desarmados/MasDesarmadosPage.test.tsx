import { screen, within } from '@testing-library/react'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import type { VehiculoDesarmado } from '../api/desarmadosApi'
import { MasDesarmadosPage } from './MasDesarmadosPage'

const desarmado: VehiculoDesarmado = {
  vehiculo: {
    caso_uuid: 'caso-1',
    rp: 99001,
    marca: 'Volkswagen',
    modelo: 'Amarok',
    anio: 2016,
    ubicacion: 'Predio Ruta',
    donde_esta: 'Zona A · Sector 3',
  },
  piezas: {
    total: 40,
    puestas: 6,
    desarmadas: 34,
    en_deposito: 20,
    entregadas: 12,
    dadas_de_baja: 2,
  },
  porcentaje_desarmado: 85,
  ordenes_abiertas: 1,
}

const abrir = (respuesta: (llamada: LlamadaApi) => Response) => {
  const llamadas = stubApi({ 'GET /ordenes/mas-desarmados': respuesta })
  renderWithProviders(<MasDesarmadosPage />, {
    perfil: { ...perfilDePrueba, permisos: ['casos.logistica'] },
  })
  return llamadas
}

it('muestra cada vehículo con cuánto se desarmó y cuánto le queda puesto, en el orden del servidor y sin acciones', async () => {
  const otro = {
    ...desarmado,
    vehiculo: { ...desarmado.vehiculo, caso_uuid: 'caso-2', rp: 99002, donde_esta: null },
    porcentaje_desarmado: 60,
  }
  const llamadas = abrir(pagina([desarmado, otro]))
  const tabla = within(await screen.findByRole('table', { name: 'Los más desarmados' }))
  const [, primera, segunda] = tabla.getAllByRole('row')
  expect(primera).toHaveTextContent('RP 99001')
  expect(primera).toHaveTextContent('Volkswagen Amarok 2016')
  expect(primera).toHaveTextContent('Zona A · Sector 3')
  expect(primera).toHaveTextContent('85 %')
  expect(primera).toHaveTextContent('6 de 40')
  expect(segunda).toHaveTextContent('RP 99002')
  // Sin sector, al menos el predio.
  expect(segunda).toHaveTextContent('Predio Ruta')
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.queryByRole('link')).toBeNull()
  expect(llamadas.map(({ clave }) => clave)).toEqual(['GET /ordenes/mas-desarmados'])
})

it('dice cuando todavía no hay ninguno, cuando falla y cuando el servidor no lo permite', async () => {
  const { unmount } = renderizado(pagina([]))
  expect(await screen.findByText('Todavía no hay vehículos desarmados')).toBeInTheDocument()
  unmount()
  const roto = renderizado(() => jsonResponse(500, { message: 'Se cayó.' }))
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  roto.unmount()
  renderizado(() => jsonResponse(403, { message: 'No.' }))
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})

function renderizado(respuesta: (llamada: LlamadaApi) => Response) {
  stubApi({ 'GET /ordenes/mas-desarmados': respuesta })
  return renderWithProviders(<MasDesarmadosPage />, {
    perfil: { ...perfilDePrueba, permisos: ['ordenes.ver_todas'] },
  })
}
