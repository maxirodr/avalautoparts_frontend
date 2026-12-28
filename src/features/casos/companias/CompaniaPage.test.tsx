import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { companiaDePrueba } from '../casosDePrueba'
import { CompaniaPage } from './CompaniaPage'
import { CompaniasPage } from './CompaniasPage'

const aviso = (tipo_aviso: string, nombre: string, activo = true) => ({
  tipo_aviso,
  nombre,
  activo,
})
const tramitador = (id: number, nombre: string, avisos: string[]) => ({
  id,
  nombre,
  email: `${nombre.toLowerCase()}@e2e.test`,
  activo: true,
  avisos,
})
const lecturas = {
  'GET /casos/companias/com-1': ok(companiaDePrueba),
  'GET /avisos/companias/1/tramitadores': ok({
    tramitadores: [tramitador(1, 'Primero', ['retiro']), tramitador(2, 'Segundo', [])],
    avisos_disponibles: [
      aviso('retiro', 'Retiro del vehículo'),
      aviso('llegada', 'Llegada', false),
    ],
  }),
  'GET /avisos/companias/1/envios': pagina([
    {
      asunto: 'Se retiró el ZZ999ZZ',
      cuerpo: 'Hola',
      email: 'tramitador@e2e.test',
      estado: 'fallido',
      creado_at: '2026-12-02T12:00:00Z',
      enviado_at: null,
    },
  ]),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const abrir = (permisos: Permission[] = ['casos.companias']) => {
  renderWithProviders(<CompaniaPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/companias/:uuid',
    entry: '/companias/com-1',
  })
}

describe('CompaniaPage', () => {
  it('a quien solo mira los casos le muestra la compañía, sin nada para cambiar', async () => {
    stubApi(lecturas)
    abrir(['casos.ver'])

    expect(await screen.findByRole('table', { name: 'Tramitadores de la compañía' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Cambiar sus datos' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sumar un tramitador' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Cambiar a / })).toBeNull()
  })

  it('a quien consulta los avisos le muestra a quién le llega cada uno, sin casilleros', async () => {
    stubApi(lecturas)
    abrir(['casos.ver', 'avisos.consultar'])

    const region = await screen.findByRole('region', { name: 'A quién le llega cada aviso' })
    expect(await within(region).findByText('Primero: Le llega Retiro del vehículo')).toBeVisible()
    expect(within(region).getByText('Segundo: No le llega ningún aviso')).toBeVisible()
    expect(within(region).getByText('Desde acá no podés cambiar nada.')).toBeVisible()
    expect(within(region).queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Guardar a quién le llega' })).toBeNull()
  })

  it('a quien solo mira los casos no le muestra a quién le llega cada aviso', async () => {
    stubApi(lecturas)
    abrir(['casos.ver'])

    expect(await screen.findByRole('table', { name: 'Tramitadores de la compañía' })).toBeVisible()
    expect(screen.queryByRole('region', { name: 'A quién le llega cada aviso' })).toBeNull()
  })

  it('elige a quién le llega cada aviso y manda la grilla entera', async () => {
    const llamadas = stubApi({
      ...lecturas,
      'PUT /avisos/companias/1/tramitadores': ok(null, 'Se guardó a quién le llega cada aviso.'),
    })
    abrir()
    const segundo = await screen.findByRole('group', { name: 'Segundo' })
    const guardar = screen.getByRole('button', { name: 'Guardar a quién le llega' })
    expect(guardar).toBeDisabled()
    await userEvent.click(within(segundo).getByRole('checkbox', { name: 'Llegada (apagado)' }))
    await userEvent.click(guardar)

    expect(await screen.findByText('Se guardó a quién le llega cada aviso.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      tramitadores: [
        { id: 1, avisos: ['retiro'] },
        { id: 2, avisos: ['llegada'] },
      ],
    })
  })

  it('muestra lo que se le avisó, y si algo no salió lo dice', async () => {
    stubApi(lecturas)
    abrir()
    const envio = await screen.findByRole('row', { name: /Se retiró el ZZ999ZZ/ })
    expect(within(envio).getByText('No salió')).toBeVisible()
  })

  it('suma un tramitador; el correo repetido lo rechaza el servidor y se ve en la ventana', async () => {
    const llamadas = stubApi({
      ...lecturas,
      'POST /casos/companias/com-1/tramitadores': () =>
        jsonResponse(422, { message: 'Esa compañía ya tiene un tramitador con ese correo.' }),
    })
    abrir()
    await userEvent.click(await screen.findByRole('button', { name: 'Sumar un tramitador' }))
    const ventana = screen.getByRole('dialog')
    await userEvent.type(within(ventana).getByLabelText('Nombre'), 'Otro Ficticio')
    await userEvent.click(within(ventana).getByRole('button', { name: 'Guardar' }))
    expect(await within(ventana).findByText(/necesita un correo/)).toBeVisible()

    await userEvent.type(within(ventana).getByLabelText('Correo'), 'tramitador@e2e.test')
    await userEvent.click(within(ventana).getByRole('button', { name: 'Guardar' }))
    expect(
      await within(ventana).findByText('Esa compañía ya tiene un tramitador con ese correo.'),
    ).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      nombre: 'Otro Ficticio',
      email: 'tramitador@e2e.test',
      telefono: null,
      activo: true,
    })
  })
})

describe('CompaniasPage', () => {
  it('suma una compañía con sus correos, uno por renglón, y abre su ficha', async () => {
    const llamadas = stubApi({
      'GET /casos/companias': pagina([companiaDePrueba]),
      'POST /casos/companias': ok({ ...companiaDePrueba, uuid: 'com-2' }, 'Quedó en la lista.'),
    })
    renderWithProviders(<CompaniasPage />, {
      perfil: { ...perfilDePrueba, permisos: ['casos.companias'] },
      otherRoutes: { '/companias/:uuid': <p>Su ficha</p> },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Sumar una compañía' }))
    await userEvent.type(screen.getByLabelText('Razón social'), 'Cooperativa Ficticia')
    await userEvent.type(screen.getByLabelText('Correos'), 'uno@e2e.test{Enter}dos')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Uno de los correos no es válido.')).toBeVisible()
    await userEvent.type(screen.getByLabelText('Correos'), '@e2e.test')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Su ficha')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toMatchObject({
      razon_social: 'Cooperativa Ficticia',
      cuit: null,
      emails: ['uno@e2e.test', 'dos@e2e.test'],
      costo_04c: null,
      activo: true,
    })
  })
})
