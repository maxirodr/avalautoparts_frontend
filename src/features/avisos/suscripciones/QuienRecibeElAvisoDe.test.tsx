import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { QuienRecibeElAvisoDe } from './QuienRecibeElAvisoDe'

const RUTA = '/avisos/suscripciones/factura_faltante'
const nadie = { tipo: 'factura_faltante', personas: [], roles: [], permisos: [] }
const opciones = {
  tipo: 'factura_faltante',
  personas: [{ uuid: 'per-1', nombre: 'Persona Prueba', activo: true }],
  roles: [{ uuid: 'rol-1', nombre: 'Administración', activo: true }],
  permisos: [],
}
const TITULO = 'A quién se le avisa el reclamo de facturas de compra'

function mostrar(puedeElegir: boolean, onDone: (mensaje: string) => void = () => null) {
  renderWithProviders(
    <QuienRecibeElAvisoDe
      tipo="factura_faltante"
      titulo={TITULO}
      descripcion="Reciben un aviso cuando se le reclama una factura a un proveedor."
      puedeElegir={puedeElegir}
      onDone={onDone}
    />,
    { perfil: perfilDePrueba },
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('QuienRecibeElAvisoDe', () => {
  it('sin nadie elegido, dice que les llega a los administradores generales', async () => {
    stubApi({ [`GET ${RUTA}`]: ok(nadie) })
    mostrar(true)

    const region = await screen.findByRole('region', { name: TITULO })
    expect(within(region).getByText('Los administradores generales')).toBeVisible()
  })

  it('quien no puede elegir lo ve, sin el botón y sin pedir a quién se puede elegir', async () => {
    const llamadas = stubApi({ [`GET ${RUTA}`]: ok(nadie) })
    mostrar(false)

    expect(await screen.findByText('Los administradores generales')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Cambiar a quién se avisa' })).toBeNull()
    expect(llamadas.some(({ clave }) => clave.endsWith('/opciones'))).toBe(false)
  })

  it('quien puede, elige a una persona y se guarda', async () => {
    const onDone = vi.fn()
    const llamadas = stubApi({
      [`GET ${RUTA}`]: ok(nadie),
      [`GET ${RUTA}/opciones`]: ok(opciones),
      [`PUT ${RUTA}`]: ok(
        { ...nadie, personas: [{ uuid: 'per-1', nombre: 'Persona Prueba', activo: true }] },
        'Se guardó a quién le llega el aviso.',
      ),
    })
    mostrar(true, onDone)

    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar a quién se avisa' }))
    const ventana = within(screen.getByRole('dialog', { name: 'A quién se le avisa' }))
    await userEvent.click(await ventana.findByRole('checkbox', { name: 'Persona Prueba' }))
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar a quién se avisa' }))

    await vi.waitFor(() => {
      expect(onDone).toHaveBeenCalledWith('Se guardó a quién le llega el aviso.')
    })
    expect(await screen.findByText('Persona Prueba')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      personas: ['per-1'],
      roles: [],
      permisos: [],
    })
  })
})
