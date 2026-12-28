import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { companiaDePrueba, fichaDelCaso, opcionesDeCasos } from '../casosDePrueba'
import { useAvisoDePantalla } from '../componentes/avisoDePantalla'
import { NuevoCasoPage } from './NuevoCasoPage'

const CLAVE_LOCAL = 'aval:borrador:usuario-prueba-1:alta_caso:nuevo'
const lecturas = {
  'GET /casos/opciones': ok(opcionesDeCasos),
  'GET /casos/rp-propuesto': ok({ rp: 4012 }),
  'GET /casos/marcas/1/modelos': ok([{ id: 10, nombre: 'Modelo Uno' }]),
  'GET /casos/companias': pagina([companiaDePrueba]),
  'GET /casos/companias/com-1': ok(companiaDePrueba),
  'GET /borradores/alta_caso/nuevo': ok(null),
  'DELETE /borradores/alta_caso/nuevo': ok(null),
  'GET /predio/ubicaciones': ok([
    { uuid: 'lugar-1', nombre: 'Depósito Ficticio de Origen', activo: true },
    { uuid: 'lugar-2', nombre: 'Lugar dado de baja', activo: false },
  ]),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

function Llegada() {
  const aviso = useAvisoDePantalla()
  return <p>{`Ficha: ${aviso?.aviso ?? ''} ${aviso?.problema ?? ''}`}</p>
}

const abrir = () =>
  renderWithProviders(<NuevoCasoPage />, {
    perfil: { ...perfilDePrueba, permisos: ['casos.crear', 'casos.editar'] },
    otherRoutes: { '/casos/:uuid': <Llegada /> },
  })

describe('NuevoCasoPage', () => {
  it('da de alta el caso con lo elegido, sube las fotos y muestra el RP que quedó', async () => {
    const llamadas = stubApi({
      ...lecturas,
      'POST /casos': ok(fichaDelCaso, 'El caso quedó con el RP 4012.'),
      'POST /casos/caso-1/fotos': () =>
        jsonResponse(422, { message: 'El archivo no es una foto.' }),
    })
    abrir()
    expect(await screen.findByText('4012')).toBeVisible()
    await userEvent.type(screen.getByLabelText('Dominio'), 'ZZ999ZZ')
    await userEvent.selectOptions(screen.getByLabelText('Marca'), 'Marca Ficticia')
    await userEvent.selectOptions(await screen.findByLabelText('Modelo'), 'Modelo Uno')
    await userEvent.selectOptions(screen.getByLabelText('Tipo de caso'), '04CAM')
    await userEvent.type(
      screen.getAllByLabelText('Número de formulario')[1] ?? document.body,
      '04-9',
    )
    await userEvent.selectOptions(screen.getByLabelText('Compañía'), 'Aseguradora Ficticia')
    await userEvent.selectOptions(
      await screen.findByLabelText('Tramitador'),
      'Tramitador Ficticio · tramitador@e2e.test',
    )
    const dondeEsta = screen.getByLabelText('Dónde está hoy')
    expect(dondeEsta).toHaveDisplayValue('Todavía no se sabe')
    expect(screen.queryByRole('option', { name: 'Lugar dado de baja' })).toBeNull()
    await userEvent.selectOptions(dondeEsta, 'Depósito Ficticio de Origen')
    await userEvent.upload(
      screen.getByLabelText('Elegir fotos'),
      new File(['x'], 'frente.jpg', { type: 'image/jpeg' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Dar de alta el caso' }))

    expect(await screen.findByText(/El caso quedó con el RP 4012/)).toHaveTextContent(
      'Quedaron fotos sin subir. frente.jpg: El archivo no es una foto.',
    )
    expect(llamadas.find(({ clave }) => clave === 'POST /casos')?.body).toMatchObject({
      tipo_caso: 'baja_04cam',
      variante_08: null,
      compania: 'com-1',
      tramitador: 'tra-1',
      vehiculo: { dominio: 'ZZ999ZZ', marca_id: 1, modelo_id: 10, anio: null },
      formularios: [
        { parte: 'chasis' },
        { parte: 'motor', numero_formulario: '04-9', fecha: null },
      ],
      ubicacion_inicial: 'lugar-1',
      borrador: 'nuevo',
    })
    await waitFor(() => {
      expect(localStorage.getItem(CLAVE_LOCAL)).toBeNull()
    })
  })

  it('sin tipo ni dominio no manda nada y dice qué falta; un rechazo del servidor va a su campo', async () => {
    const llamadas = stubApi({
      ...lecturas,
      'POST /casos': () =>
        jsonResponse(422, {
          message: 'Revisá los datos.',
          errors: { 'vehiculo.dominio': ['El dominio no es válido.'] },
        }),
    })
    abrir()
    const mandar = await screen.findByRole('button', { name: 'Dar de alta el caso' })
    await userEvent.click(mandar)
    expect(await screen.findByText('Elegí el tipo de caso.')).toBeVisible()
    expect(screen.getByText('Cargá el dominio o el número de chasis.')).toBeVisible()
    expect(llamadas.some(({ clave }) => clave === 'POST /casos')).toBe(false)

    await userEvent.type(screen.getByLabelText('Dominio'), 'ZZ999ZZ')
    await userEvent.selectOptions(screen.getByLabelText('Tipo de caso'), '04D')
    await userEvent.click(mandar)
    expect(await screen.findByText('El dominio no es válido.')).toBeVisible()
    expect(mandar).toBeEnabled()
  })

  it('lo cargado a medias se retoma al volver, y se puede empezar de nuevo', async () => {
    stubApi(lecturas)
    const { unmount } = abrir()
    await userEvent.type(await screen.findByLabelText('Dominio'), 'ZZ123')
    await waitFor(() => {
      expect(localStorage.getItem(CLAVE_LOCAL)).toContain('ZZ123')
    })
    unmount()

    abrir()
    expect(await screen.findByText('Seguís desde lo último que se guardó.')).toBeVisible()
    expect(screen.getByLabelText('Dominio')).toHaveValue('ZZ123')
    await userEvent.click(screen.getByRole('button', { name: 'Empezar de nuevo' }))
    expect(screen.getByLabelText('Dominio')).toHaveValue('')
  })

  it('si el borrador quedó en el servidor, desde otra computadora se retoma igual', async () => {
    stubApi({
      ...lecturas,
      'GET /borradores/alta_caso/nuevo': ok({
        tipo: 'alta_caso',
        clave: 'nuevo',
        version: 3,
        payload: {
          version: 1,
          savedAt: '2026-12-20T12:00:00Z',
          // Así lo devuelve el servidor: los formularios vacíos, como arreglo.
          value: { numero_siniestro: 'SIN-7', formularios: [] },
        },
      }),
    })
    abrir()
    expect(await screen.findByLabelText('Número de siniestro')).toHaveValue('SIN-7')
    expect(screen.getByText('Seguís desde lo último que se guardó.')).toBeVisible()
  })
})
