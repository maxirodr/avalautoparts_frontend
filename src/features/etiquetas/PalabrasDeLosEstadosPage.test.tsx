import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { PalabrasDeLosEstadosPage } from './PalabrasDeLosEstadosPage'

const enPredio = {
  id: 7,
  circuito: 'Casos',
  estado: 'En el predio',
  etiqueta: 'En el predio',
  color: 'verde',
  orden: 1,
}
const lecturas = { 'GET /etiquetas-estado': ok([enPredio]) }

const abrir = (permisos: Permission[]) => {
  renderWithProviders(<PalabrasDeLosEstadosPage />, { perfil: { ...perfilDePrueba, permisos } })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('PalabrasDeLosEstadosPage', () => {
  it('quien edita cambia la palabra y manda el color que ya tenía', async () => {
    const llamadas = stubApi({
      ...lecturas,
      'PUT /etiquetas-estado/7': ok({ ...enPredio, etiqueta: 'Ya llegó' }, 'Se guardó la palabra.'),
    })
    abrir(['parametros.editar'])

    await userEvent.click(
      await screen.findByRole('button', { name: 'Cambiar la palabra de En el predio' }),
    )
    const ventana = within(screen.getByRole('dialog', { name: 'Cambiar la palabra' }))
    const campo = ventana.getByLabelText('Palabra que se ve')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'Ya llegó')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar la palabra' }))

    expect(await screen.findByText('Se guardó la palabra.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      etiqueta: 'Ya llegó',
      color: 'verde',
    })
  })

  it('sin palabra no manda nada y dice qué falta', async () => {
    const llamadas = stubApi(lecturas)
    abrir(['parametros.editar'])

    await userEvent.click(
      await screen.findByRole('button', { name: 'Cambiar la palabra de En el predio' }),
    )
    await userEvent.clear(screen.getByLabelText('Palabra que se ve'))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar la palabra' }))

    expect(await screen.findByText('Escribí la palabra que se va a ver.')).toBeVisible()
    expect(llamadas.some(({ clave }) => clave.startsWith('PUT'))).toBe(false)
  })

  it('un estado que ningún módulo nombra va aparte, sin mostrar su código', async () => {
    const suelta = { ...enPredio, id: 8, circuito: null, estado: null, etiqueta: 'Pendiente' }
    stubApi({ 'GET /etiquetas-estado': ok([enPredio, suelta]) })
    abrir(['identidad.consultar'])

    const otros = await screen.findByRole('table', { name: 'Palabras de Otros estados' })
    expect(within(otros).getByRole('row', { name: /Pendiente/ })).toBeVisible()
  })

  it('quien solo consulta ve cada estado con su palabra, sin poder cambiarla', async () => {
    stubApi(lecturas)
    abrir(['identidad.consultar'])

    const tabla = await screen.findByRole('table', { name: 'Palabras de Casos' })
    expect(within(tabla).getByRole('row', { name: /En el predio/ })).toBeVisible()
    expect(screen.getByText(/Desde acá no podés cambiar nada\./)).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Cambiar la palabra de / })).toBeNull()
  })
})
