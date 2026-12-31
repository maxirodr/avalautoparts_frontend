import { expect, test } from '@playwright/test'
import { responder, simularApi } from './support/mockApi'
import { DESARMADOR, orden, perfilCon } from './support/ordenesDatos'
import { ordenesSimuladas } from './support/ordenesSimuladas'
import { dato } from './support/respuestas'

const SUPERVISORA = { uuid: 'e2e-usuario-supervision', nombre: 'Supervisión Prueba' }

const RECHAZADA = orden('orden-3', 'motor', {
  estado: 'rechazada',
  abierta: false,
  asignada_a: DESARMADOR,
  rechazo: {
    motivo: 'no_esta',
    motivo_etiqueta: 'No está en el vehículo',
    comentario: 'Ya lo habían sacado',
    foto: null,
    corrige_stock: true,
    ajuste: 'pendiente',
    ajuste_etiqueta: 'Corrige el stock · espera aprobación',
    autorizacion_uuid: 'autorizacion-1',
  },
  autorizaciones_pendientes: [
    {
      tipo: 'ajuste_stock_rechazo',
      accion: 'Corregir el stock por el rechazo de una orden',
      uuid: 'autorizacion-1',
    },
  ],
})

const PEDIDO = {
  uuid: 'autorizacion-1',
  accion: 'Corregir el stock por el rechazo de una orden',
  resumen: 'Motor semiarmado del RP 99001: no está en el vehículo',
  motivo: 'Ya lo habían sacado',
  estado: 'pendiente',
  estado_etiqueta: 'Esperando autorización',
  sujeto: { tipo: 'orden_desarme', uuid: 'orden-3' },
  solicitada_por: DESARMADOR,
  solicitada_at: new Date().toISOString(),
  resuelta_por: null,
  resuelta_at: null,
  motivo_resolucion: null,
  puede_resolver: true,
}

test(
  'quien autoriza el ajuste de stock abre el pedido, va a la orden rechazada y vuelve a su pedido',
  { tag: ['@H-SUP-10', '@H-SUP-07', '@H-SUP-08'] },
  async ({ page }) => {
    // Solo autoriza: no ve el tablero, pero la orden sobre la que decide sí.
    const sesion = perfilCon(SUPERVISORA, ['stock.aprobar_ajuste'])
    await simularApi(page, {
      sesion,
      alEntrar: sesion,
      extra: {
        ...ordenesSimuladas([], { ordenes: [RECHAZADA] }),
        'GET /identidad/autorizaciones/autorizacion-1': dato(PEDIDO),
      },
    })
    await page.goto('./autorizaciones/autorizacion-1')
    await expect(
      page.getByRole('heading', { name: 'Corregir el stock por el rechazo de una orden' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Ver la orden de desarme' }).click()

    await expect(page).toHaveURL(/\/ordenes\/ver\/orden-3$/)
    await expect(page.getByRole('heading', { name: 'Motor semiarmado' })).toBeVisible()
    const estado = page.getByRole('region', { name: 'Estado de la orden' })
    await expect(estado.getByText('Rechazada')).toBeVisible()
    await expect(estado.getByText('No está en el vehículo: «Ya lo habían sacado»')).toBeVisible()
    await expect(estado.getByText('Corrige el stock · espera aprobación')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Todas las órdenes' })).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    const espera = page.getByRole('region', { name: 'Autorizaciones que espera' })
    const alPedido = espera.getByRole('link', { name: 'Ver el pedido de autorización' })
    expect((await alPedido.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await alPedido.click()
    await expect(page).toHaveURL(/\/autorizaciones\/autorizacion-1$/)
  },
)

test(
  'la orden que no existe o no le toca se dice, y sin permiso no se abre',
  { tag: ['@H-VEN-10'] },
  async ({ page }) => {
    const sesion = perfilCon(SUPERVISORA, ['ordenes.ver_propias'])
    await simularApi(page, {
      sesion,
      alEntrar: sesion,
      extra: {
        // Fuera de su alcance responde igual que lo que no existe.
        'GET /ordenes/orden-ajena': (route) =>
          responder(route, 404, { message: 'No encontramos esa orden.' }),
      },
    })
    await page.goto('./ordenes/ver/orden-ajena')
    await expect(page.getByRole('heading', { name: 'No lo encontramos' })).toBeVisible()
    await expect(page.getByText('No encontramos esa orden.')).toBeVisible()

    const sinPermiso = perfilCon(SUPERVISORA, ['stock.consultar'])
    await simularApi(page, { sesion: sinPermiso, alEntrar: sinPermiso })
    await page.goto('./ordenes/ver/orden-3')
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  },
)
