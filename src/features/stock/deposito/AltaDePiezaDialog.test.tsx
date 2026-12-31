import type { Permission } from '@/app/permissions/permission'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { AltaDePiezaDialog } from './AltaDePiezaDialog'
import {
  depositoDePrueba,
  opcionesDeAltaDePrueba,
  REGLA_PIEZA_YA_EN_STOCK,
} from './depositoDePrueba'

const permisos: Permission[] = ['stock.deposito']
const perfil = { ...perfilDePrueba, permisos }
const abrir = () =>
  renderWithProviders(<AltaDePiezaDialog deposito={depositoDePrueba} onClose={() => undefined} />, {
    perfil,
  })

async function buscarElVehiculo() {
  await userEvent.type(screen.getByLabelText('RP del vehículo'), '99001')
  await userEvent.click(screen.getByRole('button', { name: 'Buscar el vehículo' }))
  return screen.findByRole('combobox', { name: 'La pieza' })
}

it('da de alta una pieza sin documentación: vehículo por RP, pieza del catálogo, estado y lugar', async () => {
  const llamadas = stubApi({
    'GET /stock/deposito/alta/opciones': ok(opcionesDeAltaDePrueba),
    'POST /stock/deposito/suc-centro/piezas': () =>
      jsonResponse(201, {
        data: {
          uuid: 'pieza-9',
          nombre: 'Butaca delantera izquierda',
          rp: 99001,
          con_documentacion: false,
          identificacion: 'RP 99001',
          situacion: 'en_estanteria',
          donde: 'Centro · Estante 7',
        },
        message: 'Pieza dada de alta.',
      }),
    'POST /stock/piezas/pieza-9/fotos': ok({ uuid: 'foto-1' }),
  })
  abrir()
  const pieza = await buscarElVehiculo()
  expect(screen.getByText(/Volkswagen Amarok 2016/)).toBeInTheDocument()
  // Lo que ya hay en el stock de ese vehículo se avisa; no se decide acá.
  expect(screen.getByRole('option', { name: 'Capot · ya hay 1 en el stock' })).toBeInTheDocument()
  await userEvent.selectOptions(pieza, 'Butaca delantera izquierda · sin documentación')
  await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Regular')
  await userEvent.type(screen.getByLabelText('Observación (opcional)'), 'Tapizado roto')
  await userEvent.selectOptions(
    screen.getByLabelText('Su lugar en la estantería (opcional)'),
    'Estante 7 · 0 libres',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))

  expect(await screen.findByText('Pieza dada de alta.')).toBeInTheDocument()
  expect(screen.getByText('RP 99001 · sin documentación')).toBeInTheDocument()
  expect(screen.getByText('Centro · Estante 7')).toBeInTheDocument()
  const alta = llamadas.find(({ clave }) => clave === 'POST /stock/deposito/suc-centro/piezas')
  expect(alta?.body).toMatchObject({
    rp: 99001,
    pieza_catalogo: 'cat-2',
    estado_conservacion: 'regular',
    observacion: 'Tapizado roto',
    estanteria: 'est-1',
  })

  // Las fotos van después, de a una, sobre la pieza recién creada.
  const foto = new File(['x'], 'butaca.jpg', { type: 'image/jpeg' })
  await userEvent.upload(screen.getByLabelText('Sacar una foto'), foto)
  expect(await screen.findByText('Fotos: 1 de 3')).toBeInTheDocument()
})

it('no manda nada sin la pieza y sin el estado', async () => {
  const llamadas = stubApi({ 'GET /stock/deposito/alta/opciones': ok(opcionesDeAltaDePrueba) })
  abrir()
  await buscarElVehiculo()
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
  expect(await screen.findByText('Elegí la pieza.')).toBeInTheDocument()
  expect(screen.getByText('Ponele el estado a la pieza.')).toBeInTheDocument()
  expect(llamadas.filter(({ clave }) => clave.startsWith('POST'))).toEqual([])
})

it('el RP que no existe y la pieza que ya está se explican con lo que dice el servidor', async () => {
  const sinVehiculo = 'No hay un vehículo con ese RP.'
  stubApi({
    'GET /stock/deposito/alta/opciones': () =>
      jsonResponse(422, { message: sinVehiculo, errors: { rp: [sinVehiculo] } }),
  })
  const { unmount } = abrir()
  await userEvent.type(screen.getByLabelText('RP del vehículo'), '5{Enter}')
  expect(await screen.findByText(sinVehiculo)).toBeInTheDocument()
  unmount()

  stubApi({
    'GET /stock/deposito/alta/opciones': ok(opcionesDeAltaDePrueba),
    'POST /stock/deposito/suc-centro/piezas': () => jsonResponse(422, REGLA_PIEZA_YA_EN_STOCK),
  })
  abrir()
  await userEvent.selectOptions(await buscarElVehiculo(), 'Capot · ya hay 1 en el stock')
  await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Bueno')
  await userEvent.click(screen.getByRole('button', { name: 'Dar de alta' }))
  expect(await screen.findByText(REGLA_PIEZA_YA_EN_STOCK.message)).toBeInTheDocument()
})
