import { expect, test } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

const PEDIDO = {
  uuid: 'aut-1',
  tipo: 'accion_de_prueba',
  accion: 'Acción de prueba',
  resumen: 'Un pedido inventado',
  motivo: 'Para probar.',
  estado: 'pendiente',
  estado_etiqueta: 'Esperando autorización',
  sujeto: { tipo: 'prueba', uuid: 'suj-1' },
  solicitada_por: { uuid: 'per-1', nombre: 'Persona Prueba' },
  solicitada_at: '2026-10-06T10:12:00Z',
  resuelta_por: null,
  resuelta_at: null,
  motivo_resolucion: null,
  puede_resolver: true,
}

for (const { boton, ruta, mensaje, etiqueta } of [
  {
    boton: 'Autorizar',
    ruta: 'aprobar',
    mensaje: 'Lo autorizaste: ya se aplicó.',
    etiqueta: 'Comentario (opcional)',
  },
  { boton: 'Rechazar', ruta: 'rechazar', mensaje: 'Rechazaste el pedido.', etiqueta: 'Motivo' },
]) {
  test(`el superior llega desde su inicio, y con «${boton}» el pedido sale de su bandeja`, async ({
    page,
  }) => {
    const sesion = perfilVendedor()
    let pendientes = [PEDIDO]
    let enviado: unknown = null
    await simularApi(page, {
      sesion,
      alEntrar: sesion,
      extra: {
        'GET /identidad/inicio': (route) =>
          responder(route, 200, {
            data: {
              abre: null,
              accesos: [],
              numeros: [
                {
                  clave: 'autorizaciones_pendientes',
                  nombre: 'Pedidos esperando tu autorización',
                  valor: pendientes.length,
                  acceso: null,
                },
              ],
            },
          }),
        'GET /identidad/autorizaciones/pendientes': (route) =>
          responder(route, 200, {
            data: pendientes,
            meta: { current_page: 1, per_page: 25, total: pendientes.length, last_page: 1 },
          }),
        [`POST /identidad/autorizaciones/aut-1/${ruta}`]: (route, body) => {
          enviado = body
          pendientes = []
          return responder(route, 200, {
            data: { ...PEDIDO, puede_resolver: false },
            message: mensaje,
          })
        },
      },
    })
    await page.goto('./')
    await page.getByRole('link', { name: 'Pedidos esperando tu autorización 1' }).click()
    await page.getByRole('button', { name: `${boton}: Un pedido inventado` }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel(etiqueta).fill('Lo hablamos.')
    await ventana.getByRole('button', { name: boton, exact: true }).click()

    await expect(page.getByText(mensaje)).toBeVisible()
    await expect(page.getByText('Ningún pedido espera tu respuesta')).toBeVisible()
    expect(enviado).toEqual({ motivo: 'Lo hablamos.' })
  })
}
