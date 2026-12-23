import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { AreaQueAdministra } from './areaDelRol'
import { CrearRolDialog } from './CrearRolDialog'

const VENTAS: AreaQueAdministra = { uuid: 'area-ventas', nombre: 'Ventas' }
const matriz = {
  puede_tocar_protegidos: false,
  es_administrador_general: false,
  puede_editar: true,
  por_area: true,
  roles: [],
  permisos: [],
}

/** Las áreas llegan con el diálogo ya abierto, como pasa contra el servidor real. */
function AreasQueLleganDespues() {
  const [areas, setAreas] = useState<AreaQueAdministra[]>([])
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAreas([VENTAS])
        }}
      >
        Llegan las áreas
      </button>
      <CrearRolDialog areas={areas} onClose={() => null} onDone={() => null} />
    </>
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CrearRolDialog', () => {
  it('con una sola área, la manda aunque las áreas lleguen con el diálogo abierto', async () => {
    const llamadas = stubApi({ 'POST /identidad/roles': ok(matriz, 'Se creó el rol.') })
    renderWithProviders(<AreasQueLleganDespues />, { perfil: perfilDePrueba })
    await userEvent.click(screen.getByRole('button', { name: 'Llegan las áreas' }))

    const ventana = within(screen.getByRole('dialog'))
    expect(ventana.getByLabelText('Área del rol')).toHaveValue('area-ventas')
    await userEvent.type(ventana.getByLabelText('Nombre del rol'), 'Mostrador de Ventas')
    await userEvent.click(ventana.getByRole('button', { name: 'Crear el rol' }))

    expect(ventana.queryByText('Elegí en qué área queda el rol.')).toBeNull()
    await vi.waitFor(() => {
      expect(llamadas.find(({ clave }) => clave === 'POST /identidad/roles')?.body).toEqual({
        nombre: 'Mostrador de Ventas',
        area: 'area-ventas',
        solo_lectura: false,
        externo: false,
      })
    })
  })
})
