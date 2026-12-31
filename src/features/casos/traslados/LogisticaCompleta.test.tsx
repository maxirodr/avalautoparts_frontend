import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import {
  aMedioDesarmar,
  mandadoADesarmar,
  partidoEnLogistica,
} from '@/features/ordenes/logistica/logisticaDePrueba'
import { detalleLimpio, marca } from '@/features/stock/compactacion/compactacionDePrueba'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import { LogisticaPage } from './LogisticaPage'
import { lugares, otroParado, parado } from './trasladosDePrueba'
import { VehiculosTab } from './VehiculosTab'

afterEach(() => {
  vi.unstubAllGlobals()
})

const DE_ORDENES = 'GET /ordenes/logistica/vehiculos'
const MAS_DESARMADOS = 'GET /ordenes/mas-desarmados'
const base = {
  'GET /predio/ubicaciones': ok(lugares),
  'GET /casos/logistica/lugares-libres': ok([
    { uuid: 'ubi-1', nombre: 'La Loma', tope: 10, ocupados: 9, libres: 1 },
  ]),
  'GET /casos/logistica/vehiculos': pagina([parado, otroParado]),
  [MAS_DESARMADOS]: pagina([]),
}
function abrir(
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  ...permisos: Permission[]
) {
  const llamadas = stubApi({ ...base, ...respuestas })
  renderWithProviders(<LogisticaPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/logistica',
    entry: '/logistica',
    children: <VehiculosTab />,
  })
  return llamadas
}
const fila = (dominio: RegExp) => within(screen.getByRole('row', { name: dominio }))

describe('Logística completa', () => {
  it('suma a cada vehículo cuánto le queda por desarmar y sus pedidos a las grúas con estado y responsable', async () => {
    const llamadas = abrir(
      { [DE_ORDENES]: ok([mandadoADesarmar, partidoEnLogistica]) },
      'casos.logistica',
    )
    const primero = fila(await screen.findByText(/ZZ999ZZ/).then(() => /ZZ999ZZ/))
    expect(await primero.findByText('Le quedan 8 piezas de 20')).toBeInTheDocument()
    expect(primero.getByText('60 % desarmado')).toBeInTheDocument()
    expect(primero.getByText('2 órdenes abiertas')).toBeInTheDocument()
    expect(primero.getByText('Tomado')).toBeInTheDocument()
    expect(primero.getByText(/A Desarme de interior · lo lleva Gruista Prueba/)).toBeInTheDocument()
    expect(primero.getByText('Esperando que lo lleven')).toBeInTheDocument()

    const partido = fila(/ZZ888ZZ/)
    expect(partido.getByText('Sin piezas cargadas')).toBeInTheDocument()
    expect(partido.getByText('Chasis')).toBeInTheDocument()
    expect(partido.getByText('Listo para compactar')).toBeInTheDocument()
    expect(partido.getByText(/Sigue ocupando su lugar/)).toBeInTheDocument()
    // Quien solo mira no decide.
    expect(screen.queryByRole('button', { name: /Mandar al desarme de interior/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Mandar a compactar/ })).toBeNull()
    expect(llamadas.find(({ clave }) => clave === DE_ORDENES)?.query.getAll('casos[]')).toEqual([
      'caso-1',
      'caso-2',
    ])
  })

  it('con su permiso manda el vehículo al desarme de interior y muestra lo que contesta el servidor', async () => {
    let mandado = false
    const llamadas = abrir(
      {
        [DE_ORDENES]: () => ok([mandado ? mandadoADesarmar : aMedioDesarmar])(),
        'POST /ordenes/logistica/vehiculos/caso-1/desarme-interior': () => {
          mandado = true
          return ok(
            mandadoADesarmar,
            'Quedó mandado al desarme de interior. Se generó el pedido a las grúas para llevarlo.',
          )()
        },
      },
      'casos.logistica',
      'casos.mandar_desarmar',
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Mandar al desarme de interior: RP 4005' }),
    )
    // Sin el permiso de compactar, esa decisión no se ofrece.
    expect(screen.queryByRole('button', { name: /Mandar a compactar/ })).toBeNull()
    const ventana = within(
      screen.getByRole('dialog', { name: 'Mandar al desarme de interior: RP 4005' }),
    )
    await userEvent.type(ventana.getByLabelText(/Nota/), 'Terminarlo esta semana')
    await userEvent.click(ventana.getByRole('button', { name: 'Mandarlo al desarme de interior' }))

    expect(
      await screen.findByText(
        'Quedó mandado al desarme de interior. Se generó el pedido a las grúas para llevarlo.',
      ),
    ).toBeVisible()
    expect(await screen.findByText('Esperando que lo lleven')).toBeVisible()
    expect(screen.queryByRole('button', { name: /Mandar al desarme de interior/ })).toBeNull()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      estructura: null,
      nota: 'Terminarlo esta semana',
    })
  })

  it('si el servidor no deja mandarlo a desarmar, muestra su motivo', async () => {
    abrir(
      {
        [DE_ORDENES]: ok([aMedioDesarmar]),
        'POST /ordenes/logistica/vehiculos/caso-1/desarme-interior': () =>
          jsonResponse(422, {
            message: 'El vehículo es un Caso Complicado: no se manda a desarmar.',
            errors: { regla: 'caso_complicado' },
          }),
      },
      'casos.mandar_desarmar',
      'casos.marcar_complicado',
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Mandar al desarme de interior: RP 4005' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Mandarlo al desarme de interior' }))
    expect(
      await screen.findByText('El vehículo es un Caso Complicado: no se manda a desarmar.'),
    ).toBeVisible()
  })

  it('con su permiso lo manda a compactar: pide confirmación y motivo, y avisa que sigue en su lugar', async () => {
    const llamadas = abrir(
      {
        [DE_ORDENES]: ok([aMedioDesarmar]),
        'GET /stock/compactaciones/vehiculos/caso-1': ok(detalleLimpio),
        'POST /stock/compactaciones/vehiculos/caso-1': ok(
          { ...marca, via: 'logistica', motivo: 'No vale la pena' },
          'Quedó listo para compactar. Sigue ocupando su lugar hasta que se lo lleven.',
        ),
      },
      'casos.logistica',
      'stock.compactar',
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Mandar a compactar RP 4005' }))
    expect(screen.queryByRole('button', { name: /Mandar al desarme de interior/ })).toBeNull()
    const ventana = within(screen.getByRole('dialog', { name: '¿Está seguro de compactarlo?' }))
    const si = await ventana.findByRole('button', { name: 'Sí, marcarlo listo para compactar' })
    await userEvent.click(si)
    expect(await ventana.findByText(/Decí por qué se compacta/)).toBeVisible()
    await userEvent.type(ventana.getByLabelText('Por qué se compacta'), 'No vale la pena')
    await userEvent.click(si)

    expect(
      await screen.findByText('Sigue ocupando su lugar (La Loma · T-1) hasta que se lo lleven.'),
    ).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      desde: 'logistica',
      estructura: null,
      confirmada: true,
      motivo: 'No vale la pena',
    })
  })

  it('si falla lo que dan las órdenes, los vehículos y los lugares libres siguen a la vista y avisa qué faltó', async () => {
    abrir(
      {
        [DE_ORDENES]: () => jsonResponse(500, { message: 'El servidor no respondió.' }),
        [MAS_DESARMADOS]: () => jsonResponse(500, { message: 'No se pudo leer la lista.' }),
      },
      'casos.logistica',
    )
    expect(await screen.findByRole('row', { name: /ZZ999ZZ/ })).toBeVisible()
    expect(await screen.findByText(/1 lugar libre/)).toBeVisible()
    expect(
      await screen.findByText('No se pudo cargar la lista de los más desarmados.'),
    ).toBeVisible()
    expect(
      await screen.findByText(
        'No se pudo cargar cuánto le queda por desarmar a cada vehículo ni sus pedidos a las grúas.',
      ),
    ).toBeVisible()
    expect(screen.getByText(/El servidor no respondió\./)).toBeVisible()
    expect(screen.getByText(/No se pudo leer la lista\./)).toBeVisible()
  })

  it('quien no tiene permiso sobre las órdenes ve la logística de siempre, sin pedir lo demás', async () => {
    const llamadas = abrir({}, 'casos.trasladar')
    expect(await screen.findByRole('row', { name: /ZZ999ZZ/ })).toBeVisible()
    expect(screen.queryByRole('columnheader', { name: 'Le queda por desarmar' })).toBeNull()
    expect(llamadas.some(({ clave }) => clave.startsWith('GET /ordenes'))).toBe(false)
  })
})
