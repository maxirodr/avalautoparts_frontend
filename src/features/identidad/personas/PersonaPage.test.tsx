import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { PersonaPage } from './PersonaPage'
import { fichaDePrueba, opcionesDePrueba } from './personasDePrueba'

const RUTA = '/identidad/usuarios/per-1'
const lecturas = {
  [`GET ${RUTA}`]: ok(fichaDePrueba),
  'GET /identidad/usuarios/opciones': ok(opcionesDePrueba),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

function abrir() {
  renderWithProviders(<PersonaPage />, {
    perfil: perfilDePrueba,
    path: '/usuarios/:uuid',
    entry: '/usuarios/per-1',
  })
}

describe('PersonaPage', () => {
  it('tocar un rol lo guarda en el momento, con la lista completa', async () => {
    const buscador = { uuid: 'rol-buscador', nombre: 'Buscador' }
    const llamadas = stubApi({
      ...lecturas,
      [`PUT ${RUTA}/roles`]: ok(
        { ...fichaDePrueba, roles: [...fichaDePrueba.roles, buscador] },
        'Se guardaron los roles.',
      ),
    })
    abrir()
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Buscador' }))

    expect(await screen.findByText('Se guardaron los roles.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      roles: ['rol-vendedor', 'rol-buscador'],
    })
    expect(screen.getByRole('checkbox', { name: 'Buscador' })).toBeChecked()
  })

  it('no deja tocar un rol que quien edita no administra ni ofrece los desactivados', async () => {
    stubApi(lecturas)
    abrir()

    expect(await screen.findByRole('checkbox', { name: 'Administrador' })).toBeDisabled()
    expect(screen.queryByRole('checkbox', { name: /Colaborador externo/ })).toBeNull()
  })

  it('si el servidor rechaza el rol, muestra el motivo y el casillero vuelve a como estaba', async () => {
    stubApi({
      ...lecturas,
      [`PUT ${RUTA}/roles`]: () =>
        jsonResponse(403, { message: 'No podés dar ni quitar el rol «Buscador».' }),
    })
    abrir()
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Buscador' }))

    expect(await screen.findByText('No podés dar ni quitar el rol «Buscador».')).toBeVisible()
    expect(screen.getByRole('checkbox', { name: 'Buscador' })).not.toBeChecked()
  })

  it('suma un acceso puntual solo con motivo, y ofrece los que hoy no tiene', async () => {
    const llamadas = stubApi({
      ...lecturas,
      [`PUT ${RUTA}/ajustes/stock.consultar`]: ok(fichaDePrueba, 'Se guardó el acceso puntual.'),
    })
    abrir()
    await userEvent.click(await screen.findByRole('button', { name: 'Sumar o quitar un acceso' }))
    const ventana = within(screen.getByRole('dialog'))

    expect(ventana.getByRole('option', { name: 'Consultar el stock' })).toBeInTheDocument()
    expect(ventana.queryByRole('option', { name: 'Armar la venta' })).toBeNull()
    expect(ventana.queryByRole('option', { name: /caso complicado/ })).toBeNull()

    await userEvent.selectOptions(ventana.getByLabelText('Acceso'), 'stock.consultar')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar el acceso' }))
    expect(
      await ventana.findByText('Contá por qué se hace el ajuste: queda registrado.'),
    ).toBeVisible()
    expect(llamadas.some(({ clave }) => clave.startsWith('PUT'))).toBe(false)

    await userEvent.type(ventana.getByLabelText('Motivo'), 'Cubre el mostrador esta semana')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar el acceso' }))
    expect(await screen.findByText('Se guardó el acceso puntual.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      efecto: 'concede',
      motivo: 'Cubre el mostrador esta semana',
    })
  })

  it('editar manda solo lo que cambió', async () => {
    const llamadas = stubApi({
      ...lecturas,
      [`PATCH ${RUTA}`]: ok(
        { ...fichaDePrueba, nombre: 'Otro Nombre' },
        'Se guardaron los cambios.',
      ),
    })
    abrir()
    const nombre = await screen.findByLabelText('Nombre')
    await userEvent.clear(nombre)
    await userEvent.type(nombre, 'Otro Nombre')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar los datos' }))

    expect(await screen.findByText('Se guardaron los cambios.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PATCH'))?.body).toEqual({
      nombre: 'Otro Nombre',
    })
  })

  it('sacar el acceso pide confirmación', async () => {
    const llamadas = stubApi({
      ...lecturas,
      [`PATCH ${RUTA}`]: ok({ ...fichaDePrueba, activo: false }, 'Se guardaron los cambios.'),
    })
    abrir()
    await userEvent.click(await screen.findByRole('button', { name: 'Sacar el acceso' }))
    expect(llamadas.some(({ clave }) => clave.startsWith('PATCH'))).toBe(false)

    const ventana = within(screen.getByRole('dialog'))
    await userEvent.click(ventana.getByRole('button', { name: 'Sacar el acceso' }))
    expect(await screen.findByRole('button', { name: 'Devolver el acceso' })).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PATCH'))?.body).toEqual({ activo: false })
  })

  it('a quien no está a su cargo la ve sin poder tocar nada', async () => {
    stubApi({ ...lecturas, [`GET ${RUTA}`]: ok({ ...fichaDePrueba, editable: false }) })
    abrir()

    expect(await screen.findByText(/no está entre las que podés cambiar/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Sacar el acceso' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Guardar los datos' })).toBeNull()
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: 'Buscador' })).toBeDisabled()
    })
  })
})
