import type { Page } from '@playwright/test'
import { enElBackend, datoDePrueba } from '../support/backend'
import { COMPANIA, darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { cerrarSesion, enElMenu, entrar, expect, test } from '../support/test'

const DOMINIO = 'ZZ253ZZ'
const PLAZO = /Días sin factura del proveedor para reclamarla/
const reclamar = () => enElBackend('artisan', 'casos:reclamar-facturas')

async function avisosDeLaCompania(page: Page) {
  await enElMenu(page, 'Compañías').click()
  await page.getByRole('link', { name: COMPANIA }).click()
  return page.getByRole('table', { name: 'Avisos a la compañía' })
}

test(
  'el sistema reclama la factura que falta a quien Administración eligió, y sin plazo no reclama y dice por qué',
  { tag: ['@H-ADM-25'] },
  async ({ page }) => {
    await entrar(page, ROLES.adm)
    await darDeAltaCaso(page, DOMINIO)
    await enElMenu(page, 'Compañías').click()
    await page.getByRole('link', { name: COMPANIA }).click()
    await page
      .getByRole('group', { name: 'Tramitador Ficticio' })
      .getByRole('checkbox', { name: 'Reclamo de factura' })
      .check()
    await page.getByRole('button', { name: 'Guardar a quién le llega' }).click()
    await expect(page.getByRole('button', { name: 'Guardar a quién le llega' })).toBeDisabled()
    // Ninguna pantalla deja elegir la fecha de alta: el caso se cargó hace un mes.
    datoDePrueba('antedatar-caso.php', DOMINIO, '30')

    await test.step('sin plazo definido no reclama nada, y el panel dice por qué', async () => {
      expect(reclamar()).toContain('Falta definir cada cuántos días se reclama')
      await page.reload()
      await expect(page.getByRole('heading', { level: 1, name: COMPANIA })).toBeVisible()
      await expect(page.getByText(DOMINIO)).toHaveCount(0)
      await cerrarSesion(page, 'Administración de Prueba · Centro')

      await entrar(page, ROLES.sis)
      await enElMenu(page, 'Parámetros').click()
      const fila = page.getByRole('row', { name: PLAZO })
      await expect(fila).toContainText('Sin definir')
      await expect(fila).toContainText('El reclamo está apagado')
      await fila.getByRole('button').click()
      const ventana = page.getByRole('dialog')
      await ventana.getByLabel('Valor', { exact: true }).fill('10')
      await ventana.getByRole('button', { name: 'Guardar' }).click()
      await expect(ventana).toHaveCount(0)
      await expect(fila).toContainText('10 días')
      await cerrarSesion(page, 'Sistema de Prueba · Centro')
    })

    await test.step('con el plazo cargado, le reclama la factura al tramitador elegido', async () => {
      expect(reclamar()).toContain('Compañías reclamadas: 1.')
      await entrar(page, ROLES.adm)
      const avisos = await avisosDeLaCompania(page)
      const reclamo = avisos.getByRole('row', { name: /Facturas que faltan/ })
      await expect(reclamo).toContainText(DOMINIO)
      await expect(reclamo).toContainText('tramitador@e2e.test')
    })
  },
)
