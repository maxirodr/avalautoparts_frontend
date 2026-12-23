import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import type { Permission } from '@/app/permissions/permission'
import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { Campana } from './components/Campana'
import { MiCorreoDeAvisos } from './components/MiCorreoDeAvisos'
import { rutaDelOrigen } from './origenDelAviso'
import { AvisosPorCorreoPage } from './pages/AvisosPorCorreoPage'
import { BandejaPage } from './pages/BandejaPage'
import { PlantillasPage } from './pages/PlantillasPage'

const aviso = {
  uuid: 'avi-1',
  tipo: 'prueba',
  titulo: 'El trámite del RP 100 está por vencer',
  cuerpo: 'Vence mañana.',
  sujeto: { tipo: 'tramite', uuid: 'tra-1' },
  leido: false,
  created_at: '2026-10-06T10:00:00Z',
}
const opciones = { perfil: perfilDePrueba }
const conPermiso = (permiso: Permission): { perfil: Perfil } => ({
  perfil: { ...perfilDePrueba, permisos: [permiso] },
})
const configuraAvisos = conPermiso('avisos.configurar')
const editaTextos = conPermiso('parametros.editar')

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Campana', () => {
  it('dice cuántos avisos hay sin leer', async () => {
    stubApi({ 'GET /avisos/resumen': ok({ no_leidos: 3, ultimos: [aviso] }) })
    renderWithProviders(<Campana />, opciones)

    expect(await screen.findByRole('link', { name: 'Avisos: 3 sin leer' })).toHaveTextContent('3')
  })
})

describe('BandejaPage', () => {
  it('arranca en los sin leer y marca uno como leído', async () => {
    const llamadas = stubApi({
      'GET /avisos/resumen': ok({ no_leidos: 1, ultimos: [aviso] }),
      'GET /avisos': pagina([aviso]),
      'POST /avisos/avi-1/leido': ok(null, 'Aviso leído.'),
    })
    renderWithProviders(<BandejaPage />, opciones)
    await userEvent.click(
      await screen.findByRole('button', { name: `Marcar como leído: ${aviso.titulo}` }),
    )

    expect(llamadas.find(({ clave }) => clave === 'GET /avisos')?.query.get('no_leidos')).toBe('1')
    expect(llamadas.some(({ clave }) => clave === 'POST /avisos/avi-1/leido')).toBe(true)
    // Después de marcarlo vuelve a pedir la bandeja.
    await vi.waitFor(() => {
      expect(llamadas.filter(({ clave }) => clave === 'GET /avisos')).toHaveLength(2)
    })
  })

  it('no enlaza al origen mientras esa pantalla no exista', async () => {
    stubApi({
      'GET /avisos/resumen': ok({ no_leidos: 1, ultimos: [aviso] }),
      'GET /avisos': pagina([aviso]),
    })
    renderWithProviders(<BandejaPage />, opciones)

    expect(await screen.findByText(aviso.titulo)).toBeVisible()
    expect(screen.queryByRole('link', { name: aviso.titulo })).toBeNull()
  })
})

describe('rutaDelOrigen', () => {
  it('arma el enlace solo para lo que tiene pantalla y esa persona puede abrir', () => {
    const administra = { ...perfilDePrueba, administra_personas: true }
    expect(rutaDelOrigen({ tipo: 'autorizacion', uuid: 'a-1' }, perfilDePrueba)).toBe(
      '/autorizaciones/a-1',
    )
    expect(rutaDelOrigen({ tipo: 'persona', uuid: 'p-1' }, administra)).toBe('/usuarios/p-1')
    expect(rutaDelOrigen({ tipo: 'persona', uuid: 'p-1' }, perfilDePrueba)).toBeNull()
    const gestiona: Perfil = { ...perfilDePrueba, permisos: ['tramites.gestionar'] }
    expect(rutaDelOrigen({ tipo: 'tramite', uuid: 't-1' }, gestiona)).toBe('/tramites/t-1')
    expect(rutaDelOrigen({ tipo: 'tramite', uuid: 't-1' }, perfilDePrueba)).toBeNull()
    expect(rutaDelOrigen({ tipo: 'orden', uuid: 'o-1' }, administra)).toBeNull()
    expect(rutaDelOrigen(null, administra)).toBeNull()
  })
})

describe('Avisos por correo', () => {
  it('en Mi cuenta se activa con un toque y muestra lo que dice el servidor', async () => {
    const llamadas = stubApi({
      'GET /avisos/mi-correo': ok({ recibir_email: false }),
      'PUT /avisos/mi-correo': ok(
        { recibir_email: true },
        'Vas a recibir tus avisos también por correo.',
      ),
    })
    renderWithProviders(<MiCorreoDeAvisos />, opciones)
    const casillero = screen.getByRole('checkbox', {
      name: 'Recibir mis avisos también por correo',
    })
    await vi.waitFor(() => {
      expect(casillero).toBeEnabled()
    })
    await userEvent.click(casillero)

    expect(await screen.findByText('Vas a recibir tus avisos también por correo.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      recibir_email: true,
    })
  })

  it('el administrador lo cambia para otra persona', async () => {
    const llamadas = stubApi({
      'GET /avisos/preferencias': pagina([
        {
          uuid: 'per-1',
          nombre: 'Persona Prueba',
          usuario: 'persona.prueba',
          email: 'persona@e2e.test',
          recibir_email: true,
        },
      ]),
      'PUT /avisos/preferencias/per-1': ok(
        { uuid: 'per-1', recibir_email: false },
        'Se guardó la preferencia de correo.',
      ),
    })
    renderWithProviders(<AvisosPorCorreoPage />, configuraAvisos)
    await userEvent.click(
      await screen.findByRole('checkbox', { name: 'Avisos por correo para Persona Prueba' }),
    )

    expect(await screen.findByText('Se guardó la preferencia de correo.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      recibir_email: false,
    })
  })
})

describe('PlantillasPage', () => {
  const plantilla = {
    uuid: 'pla-1',
    nombre: 'Retiro del vehículo',
    canal: 'email',
    asunto: 'Se retiró el {dominio}',
    cuerpo: 'Hola',
    activo: true,
  }

  it('cambia el texto y muestra el error del servidor en su campo', async () => {
    const respuestas = [
      jsonResponse(422, { message: 'Revisá.', errors: { cuerpo: ['Ese texto no sirve.'] } }),
      jsonResponse(200, { data: plantilla, message: 'Se guardó el texto del aviso.' }),
    ]
    stubApi({
      'GET /avisos/plantillas': ok([plantilla]),
      'PUT /avisos/plantillas/pla-1': () => respuestas.shift() ?? jsonResponse(500, {}),
    })
    renderWithProviders(<PlantillasPage />, editaTextos)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Editar el texto de Retiro del vehículo' }),
    )
    await userEvent.type(screen.getByLabelText('Texto'), ' a todos')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar el texto' }))
    expect(await screen.findByText('Ese texto no sirve.')).toBeVisible()

    await userEvent.type(screen.getByLabelText('Texto'), '.')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar el texto' }))
    expect(await screen.findByText('Se guardó el texto del aviso.')).toBeVisible()
  })

  it('sin textos cargados lo dice', async () => {
    stubApi({ 'GET /avisos/plantillas': ok([]) })
    renderWithProviders(<PlantillasPage />, opciones)

    expect(await screen.findByText('Todavía no hay textos cargados')).toBeVisible()
  })
})
