import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import type { Permission } from '@/app/permissions/permission'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { BateaPage } from './BateaPage'
import { BateasTab } from './BateasTab'
import { LogisticaPage } from './LogisticaPage'
import { batea, lugares, otroParado, parado, transporte, traslado } from './trasladosDePrueba'
import { TrasladosEnCursoTab } from './TrasladosEnCursoTab'
import { TransportesTab } from './TransportesTab'
import { VehiculosTab } from './VehiculosTab'

afterEach(() => {
  vi.unstubAllGlobals()
})

const maestros = {
  'GET /predio/ubicaciones': ok(lugares),
  'GET /casos/transportes': pagina([transporte]),
  'GET /casos/logistica/lugares-libres': ok([
    { uuid: 'ubi-1', nombre: 'La Loma', tope: 10, ocupados: 9, libres: 1 },
    { uuid: 'ubi-2', nombre: 'Parque Industrial', tope: 20, ocupados: 14, libres: 6 },
  ]),
}
function abrir(permisos: Permission[], solapa: ReactElement) {
  renderWithProviders(<LogisticaPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/logistica',
    entry: '/logistica',
    children: solapa,
  })
}

describe('Logística', () => {
  it('arma una batea con dos vehículos: sale de donde están parados', async () => {
    const llamadas = stubApi({
      ...maestros,
      'GET /casos/logistica/vehiculos': pagina([parado, otroParado]),
      'POST /casos/bateas': ok(batea, 'Batea 3 armada.'),
    })
    abrir(['casos.trasladar'], <VehiculosTab />)
    await userEvent.click(await screen.findByRole('checkbox', { name: /ZZ999ZZ/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /ZZ888ZZ/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Armar una batea con 2 vehículos' }))

    const ventana = within(screen.getByRole('dialog'))
    expect(ventana.getByLabelText('Desde')).toHaveValue('ubi-1')
    await userEvent.selectOptions(ventana.getByLabelText('Hasta'), 'Parque Industrial')
    await userEvent.selectOptions(ventana.getByLabelText('Transporte'), 'Grúas Ficticias')
    await userEvent.click(ventana.getByRole('button', { name: 'Armar la batea' }))

    expect(await screen.findByText('Batea 3 armada.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave === 'POST /casos/bateas')?.body).toMatchObject({
      casos: ['caso-1', 'caso-2'],
      origen: 'ubi-1',
      destino: 'ubi-2',
      transporte: 'tr-1',
    })
    expect(screen.queryByRole('link', { name: 'Transportes' })).toBeNull()
  })

  it('dice si cada vehículo está apto, con el motivo, y lo libre en cada predio', async () => {
    stubApi({
      ...maestros,
      'GET /casos/logistica/vehiculos': pagina([
        parado,
        {
          ...otroParado,
          apto: false,
          motivo_no_apto: 'El trámite de baja todavía no se envió al ente.',
        },
      ]),
    })
    abrir(['casos.ver'], <VehiculosTab />)
    const libres = within(await screen.findByRole('region', { name: 'Lugares libres' }))
    expect(libres.getByText('1 lugar libre de 10', { exact: false })).toBeVisible()
    expect(libres.getByText('6 lugares libres de 20', { exact: false })).toBeVisible()
    const filas = within(screen.getByRole('table', { name: 'Dónde está cada vehículo' }))
    expect(within(filas.getByRole('row', { name: /ZZ999ZZ/ })).getByText('Apto')).toBeVisible()
    const noApto = within(filas.getByRole('row', { name: /ZZ888ZZ/ }))
    expect(noApto.getByText('No apto')).toBeVisible()
    expect(noApto.getByText(/El trámite de baja todavía no se envió al ente\./)).toBeVisible()
  })

  it('quien solo mira no puede mover nada', async () => {
    stubApi({ ...maestros, 'GET /casos/logistica/vehiculos': pagina([parado]) })
    abrir(['casos.ver'], <VehiculosTab />)
    expect(await screen.findByRole('rowheader', { name: '4005' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Trasladar/ })).toBeNull()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('en la batea se carga el COT, y el costo no se ve si el servidor no lo manda', async () => {
    const llamadas = stubApi({
      ...maestros,
      'GET /casos/bateas/ba-1': ok(batea),
      'PUT /casos/bateas/ba-1': ok(batea, 'La batea quedó corregida.'),
    })
    renderWithProviders(<BateaPage />, {
      perfil: { ...perfilDePrueba, permisos: ['casos.trasladar'] },
      path: '/logistica/bateas/:uuid',
      entry: '/logistica/bateas/ba-1',
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Batea 3' })).toBeVisible()
    expect(screen.queryByText('Costo del viaje')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Corregir' }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.type(ventana.getByLabelText(/COT/), '123456')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('La batea quedó corregida.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toMatchObject({
      cot: '123456',
    })
  })

  it('depósito registra la salida de la batea, pero no la arma, ni la corrige ni la cancela', async () => {
    stubApi({
      ...maestros,
      'GET /casos/logistica/vehiculos': pagina([parado]),
      'GET /casos/bateas/ba-1': ok(batea),
    })
    renderWithProviders(<BateaPage />, {
      perfil: { ...perfilDePrueba, permisos: ['casos.logistica'] },
      path: '/logistica/bateas/:uuid',
      entry: '/logistica/bateas/ba-1',
    })
    expect(await screen.findByRole('button', { name: 'Registrar la salida' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Corregir' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar la batea' })).toBeNull()
  })

  it('cada batea armada muestra su estado y su responsable', async () => {
    stubApi({ ...maestros, 'GET /casos/bateas': pagina([batea]) })
    abrir(['casos.ver'], <BateasTab />)
    const fila = within(await screen.findByRole('row', { name: /Batea 3/ }))
    expect(screen.getByRole('columnheader', { name: 'Responsable' })).toBeVisible()
    expect(fila.getByText('Armada')).toBeVisible()
    expect(fila.getByText('Otra Persona Prueba')).toBeVisible()
  })

  it('cada traslado en curso muestra su estado y su responsable', async () => {
    stubApi({ ...maestros, 'GET /casos/traslados': pagina([traslado]) })
    abrir(['casos.ver'], <TrasladosEnCursoTab />)
    const orden = within(await screen.findByRole('region', { name: 'Orden 7' }))
    expect(orden.getAllByText('Pedido')[0]).toBeVisible()
    expect(orden.getByText('Responsable: Persona Prueba')).toBeVisible()
  })

  it('suma un transporte propio a la lista', async () => {
    const llamadas = stubApi({
      ...maestros,
      'POST /casos/transportes': ok(transporte, 'El transporte quedó guardado.'),
    })
    abrir(['casos.companias', 'casos.ver'], <TransportesTab />)
    await userEvent.click(await screen.findByRole('button', { name: 'Sumar un transporte' }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.type(ventana.getByLabelText('Nombre o razón social'), 'Grúa de la casa')
    await userEvent.selectOptions(ventana.getByLabelText('De quién es'), 'Propio')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('El transporte quedó guardado.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toMatchObject({
      razon_social: 'Grúa de la casa',
      propio: true,
      activo: true,
    })
  })
})
