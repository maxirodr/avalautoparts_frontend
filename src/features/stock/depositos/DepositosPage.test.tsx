import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { DepositosPage } from './DepositosPage'

const estanteria = {
  uuid: 'est-1',
  nombre: 'Estantería 1',
  tipo: 'estanteria',
  capacidad: 10,
  ocupadas: 4,
  libres: 6,
  activo: true,
}
const depositos = [
  {
    uuid: 'dep-1',
    nombre: 'Centro',
    estanterias: [
      estanteria,
      { ...estanteria, uuid: 'est-2', nombre: 'Al fondo', capacidad: null, libres: null },
    ],
  },
]
const con = (...permisos: Permission[]) => ({ ...perfilDePrueba, permisos })

it('quien trabaja en el depósito ve cuánto lugar queda, pero no las cambia', async () => {
  stubApi({ 'GET /stock/depositos': ok(depositos) })
  renderWithProviders(<DepositosPage />, { perfil: con('stock.deposito') })
  const tabla = within(await screen.findByRole('table', { name: 'Estanterías de Centro' }))
  expect(tabla.getByText('6 libres')).toBeInTheDocument()
  expect(tabla.getByText('Sin tope')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

it('quien arma las estanterías agrega una; sin capacidad queda sin tope', async () => {
  const llamadas = stubApi({
    'GET /stock/depositos': ok(depositos),
    'POST /stock/depositos/dep-1/estanterias': ok({}),
  })
  renderWithProviders(<DepositosPage />, { perfil: con('stock.configurar_deposito') })
  await userEvent.click(await screen.findByRole('button', { name: 'Agregar estantería en Centro' }))
  await userEvent.type(screen.getByLabelText('Nombre'), 'Estantería 2')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  await vi.waitFor(() => {
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      nombre: 'Estantería 2',
      tipo: 'estanteria',
      capacidad: null,
    })
  })
})
