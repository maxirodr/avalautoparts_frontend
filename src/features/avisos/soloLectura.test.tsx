import { screen } from '@testing-library/react'
import type { Permission } from '@/app/permissions/permission'
import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { HorariosPage } from '@/features/identidad/horarios/HorariosPage'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { AvisosPorCorreoPage } from './pages/AvisosPorCorreoPage'
import { PlantillasPage } from './pages/PlantillasPage'

const con = (...permisos: Permission[]): { perfil: Perfil } => ({
  perfil: { ...perfilDePrueba, permisos },
})
/** Solo lectura: tiene los de consultar y ninguno de los que cambian. */
const soloLectura = con('avisos.consultar', 'identidad.consultar')
const NADA_PARA_CAMBIAR = 'Desde acá no podés cambiar nada.'

const preferencias = {
  'GET /avisos/preferencias': pagina([
    {
      uuid: 'per-1',
      nombre: 'Persona Prueba',
      usuario: 'persona.prueba',
      email: 'persona@e2e.test',
      recibir_email: true,
    },
  ]),
}
const plantillas = {
  'GET /avisos/plantillas': ok([
    {
      uuid: 'pla-1',
      nombre: 'Retiro del vehículo',
      canal: 'email',
      asunto: 'Se retiró el {dominio}',
      cuerpo: 'Hola',
      activo: true,
    },
  ]),
}
const horarios = {
  'GET /identidad/franjas': ok({
    roles: [
      {
        uuid: 'rol-1',
        nombre: 'Vendedor',
        activo: true,
        franjas: null,
        resumen: 'Cualquier horario',
      },
    ],
    personas: [],
  }),
  'GET /avisos/suscripciones/fuera_de_horario': ok({
    tipo: 'fuera_de_horario',
    personas: [],
    roles: [],
    permisos: [],
  }),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('las pantallas de avisos para quien solo consulta', () => {
  it('ve quién recibe por correo, sin casilleros; quien configura los tiene', async () => {
    stubApi(preferencias)
    const { unmount } = renderWithProviders(<AvisosPorCorreoPage />, soloLectura)
    expect(await screen.findByText('También por correo')).toBeVisible()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByText(NADA_PARA_CAMBIAR, { exact: false })).toBeVisible()
    unmount()

    renderWithProviders(<AvisosPorCorreoPage />, con('avisos.configurar'))
    expect(
      await screen.findByRole('checkbox', { name: 'Avisos por correo para Persona Prueba' }),
    ).toBeEnabled()
    expect(screen.queryByText(NADA_PARA_CAMBIAR, { exact: false })).toBeNull()
  })

  it('lee los textos sin el botón de editar; quien edita los parámetros lo tiene', async () => {
    stubApi(plantillas)
    const { unmount } = renderWithProviders(<PlantillasPage />, soloLectura)
    expect(await screen.findByText('Se retiró el {dominio}')).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Editar el texto de / })).toBeNull()
    expect(screen.getByText(NADA_PARA_CAMBIAR, { exact: false })).toBeVisible()
    unmount()

    renderWithProviders(<PlantillasPage />, con('parametros.editar'))
    expect(
      await screen.findByRole('button', { name: 'Editar el texto de Retiro del vehículo' }),
    ).toBeVisible()
  })

  it('ve los horarios y a quién se avisa, sin botones de cambiar; quien los define los tiene', async () => {
    stubApi(horarios)
    const { unmount } = renderWithProviders(<HorariosPage />, soloLectura)
    expect(await screen.findByText('Los administradores generales')).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Cambiar/ })).toBeNull()
    expect(screen.getByText(NADA_PARA_CAMBIAR, { exact: false })).toBeVisible()
    unmount()

    renderWithProviders(<HorariosPage />, con('identidad.franjas'))
    expect(await screen.findByRole('button', { name: 'Cambiar a quién se avisa' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Cambiar el horario de Vendedor' })).toBeVisible()
  })
})
