import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { PersonasPage } from './PersonasPage'
import { fichaDePrueba, opcionesDePrueba } from './personasDePrueba'

const RAIZ = '/identidad/usuarios'
const lecturas = {
  [`GET ${RAIZ}`]: pagina([fichaDePrueba]),
  [`GET ${RAIZ}/resumen`]: ok({
    con_acceso: 1,
    sin_acceso: 3,
    todas: 4,
    por_sucursal: [{ uuid: 'suc-ruta', nombre: 'Ruta', personas: 2 }],
  }),
  [`GET ${RAIZ}/opciones`]: ok(opcionesDePrueba),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('PersonasPage', () => {
  it('arranca en las personas con acceso y filtra por estado y sucursal en el servidor', async () => {
    const llamadas = stubApi(lecturas)
    renderWithProviders(<PersonasPage />, { perfil: perfilDePrueba })

    expect(await screen.findByRole('link', { name: 'Persona Prueba' })).toBeVisible()
    await userEvent.click(await screen.findByRole('button', { name: 'Sin acceso 3' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ruta 2' }))
    await userEvent.click(screen.getByRole('button', { name: 'Todas 4' }))

    const consultas = llamadas.filter(({ clave }) => clave === `GET ${RAIZ}`)
    expect(consultas.map(({ query }) => [query.get('estado'), query.get('sucursal')])).toEqual([
      ['con_acceso', null],
      ['sin_acceso', null],
      ['sin_acceso', 'suc-ruta'],
      [null, 'suc-ruta'],
    ])
  })

  it('el alta pide los datos y manda los roles y las sucursales elegidas', async () => {
    const llamadas = stubApi({
      ...lecturas,
      [`POST ${RAIZ}`]: ok(fichaDePrueba, 'Se dio de alta a Nueva Persona.'),
    })
    renderWithProviders(<PersonasPage />, {
      perfil: { ...perfilDePrueba, administra_personas: true },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Dar de alta una persona' }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.click(ventana.getByRole('button', { name: 'Dar de alta' }))
    expect(await ventana.findByText('Poné el nombre de la persona.')).toBeVisible()
    expect(ventana.queryByRole('checkbox', { name: 'Administrador' })).toBeNull()

    await userEvent.type(ventana.getByLabelText('Nombre'), 'Nueva Persona')
    await userEvent.type(ventana.getByLabelText('Usuario'), 'Nueva.Persona')
    await userEvent.type(ventana.getByLabelText('Correo'), 'nueva@e2e.test')
    await userEvent.click(ventana.getByRole('checkbox', { name: 'Ruta' }))
    await userEvent.click(ventana.getByRole('checkbox', { name: 'Centro' }))
    await userEvent.click(ventana.getByRole('checkbox', { name: 'Vendedor' }))
    await userEvent.click(ventana.getByRole('button', { name: 'Dar de alta' }))

    expect(await screen.findByText('Se dio de alta a Nueva Persona.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      nombre: 'Nueva Persona',
      usuario: 'nueva.persona',
      email: 'nueva@e2e.test',
      area: 'area-ventas',
      sucursales: ['suc-ruta', 'suc-centro'],
      roles: ['rol-vendedor'],
    })
  })

  it('quien solo consulta no ve el alta', async () => {
    stubApi(lecturas)
    renderWithProviders(<PersonasPage />, { perfil: perfilDePrueba })
    expect(await screen.findByRole('link', { name: 'Persona Prueba' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Dar de alta una persona' })).toBeNull()
  })

  it('si el servidor dice 403, muestra «sin permiso» y no la pantalla', async () => {
    stubApi({ [`GET ${RAIZ}`]: () => jsonResponse(403, { message: 'No tenés permiso.' }) })
    renderWithProviders(<PersonasPage />, { perfil: perfilDePrueba })

    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  })

  it('nombrar administradores de área solo lo ofrece a quien puede delegar', async () => {
    const llamadas = stubApi({
      ...lecturas,
      'GET /identidad/areas': ok([
        {
          uuid: 'area-ventas',
          nombre: 'Ventas',
          activo: true,
          administradores: [{ uuid: 'per-9', nombre: 'Quien Ya Estaba', activo: true }],
        },
      ]),
      'PUT /identidad/areas/area-ventas/administradores': ok(
        [],
        'Se guardaron los administradores de Ventas.',
      ),
    })
    renderWithProviders(<PersonasPage />, {
      perfil: { ...perfilDePrueba, permisos: ['identidad.usuarios', 'identidad.delegar'] },
    })
    await userEvent.click(
      await screen.findByRole('button', { name: 'Nombrar un administrador de área' }),
    )
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.selectOptions(await ventana.findByLabelText('Área'), 'area-ventas')
    expect(ventana.getByRole('checkbox', { name: 'Quien Ya Estaba' })).toBeChecked()
    await userEvent.click(await ventana.findByRole('checkbox', { name: 'Persona Prueba' }))
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar los administradores' }))

    expect(await screen.findByText('Se guardaron los administradores de Ventas.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      personas: ['per-9', 'per-1'],
    })
  })

  it('quien solo consulta ve quién administra cada área, sin poder nombrar a nadie', async () => {
    stubApi({
      ...lecturas,
      'GET /identidad/areas': ok([
        {
          uuid: 'area-ventas',
          nombre: 'Ventas',
          activo: true,
          administradores: [{ uuid: 'per-9', nombre: 'Quien Ya Estaba', activo: true }],
        },
        { uuid: 'area-predio', nombre: 'Predio', activo: true, administradores: [] },
      ]),
    })
    renderWithProviders(<PersonasPage />, {
      perfil: { ...perfilDePrueba, permisos: ['identidad.consultar'] },
    })
    expect(screen.queryByRole('button', { name: 'Nombrar un administrador de área' })).toBeNull()
    await userEvent.click(await screen.findByRole('button', { name: 'Quién administra cada área' }))

    const ventana = within(screen.getByRole('dialog', { name: 'Quién administra cada área' }))
    const tabla = await ventana.findByRole('table', { name: 'Áreas y quién las administra' })
    expect(within(tabla).getByRole('row', { name: /Ventas/ })).toHaveTextContent('Quien Ya Estaba')
    expect(within(tabla).getByRole('row', { name: /Predio/ })).toHaveTextContent(
      'Nadie: la administra el administrador general',
    )
    expect(ventana.getByText('Desde acá no podés cambiar nada.')).toBeVisible()
    expect(ventana.queryByRole('checkbox')).toBeNull()
    expect(ventana.queryByRole('button', { name: 'Guardar los administradores' })).toBeNull()
  })

  it('sin el permiso de delegar no aparece el botón', async () => {
    stubApi(lecturas)
    renderWithProviders(<PersonasPage />, { perfil: perfilDePrueba })
    await screen.findByRole('link', { name: 'Persona Prueba' })

    expect(screen.queryByRole('button', { name: /administrador de área/ })).toBeNull()
  })
})
