import { expect, test } from '@playwright/test'
import { perfilAdministrador } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

test('define un plazo que estaba sin cargar', async ({ page }) => {
  let valor: number | null = null
  const parametro = () => ({
    clave: 'casos.reclamo_factura_dias',
    modulo: 'casos',
    tipo: 'dias',
    valor,
    descripcion: 'Días sin factura para reclamarla',
    mientras_sin_definir: valor === null ? 'El reclamo está apagado.' : null,
    vigente_desde: '2026-12-18T10:00:00-03:00',
  })
  const base = perfilAdministrador()
  const sesion = { ...base, permisos: [...base.permisos, 'parametros.editar'] }
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      'GET /parametros': (route) => responder(route, 200, { data: [parametro()] }),
      'PUT /parametros/casos.reclamo_factura_dias': (route) => {
        valor = 10
        return responder(route, 200, { data: parametro(), message: 'Se guardó el valor.' })
      },
    },
  })
  await page.goto('/parametros')
  await expect(page.getByText('El reclamo está apagado.')).toBeVisible()
  await page.getByRole('button', { name: /^Cambiar: Días sin factura/ }).click()
  await page.getByLabel('Valor', { exact: true }).fill('10')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Se guardó el valor.')).toBeVisible()
  await expect(page.getByText('10 días')).toBeVisible()
})
