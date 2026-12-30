import type { Page } from '@playwright/test'
import type { Archivo } from '../../scripts/puerta/cliente.ts'
import {
  planillaDeCasos,
  planillaDePosiciones,
  rpNuevo,
  ZONA_INVALIDA,
} from '../puertas/importacion/planillas'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

/** El predio y la zona que siembran los datos de prueba (`scripts/e2e-real/datos-predio.php`). */
const PREDIO = 'Parque Industrial'
const ZONA = { zona: 'D', sector: 2 }

async function subirYConfirmar(page: Page, planilla: string, archivo: Archivo, predio?: string) {
  await page.getByRole('link', { name: 'Subir planilla', exact: true }).click()
  await page.getByLabel('Qué planilla es').selectOption({ label: planilla })
  if (predio !== undefined) await page.getByLabel('Predio').selectOption({ label: predio })
  await page.getByLabel('Archivo').setInputFiles({
    name: archivo.nombre,
    mimeType: archivo.tipo,
    buffer: archivo.contenido,
  })
  await page.getByRole('button', { name: 'Subir y ver la vista previa' }).click()
  await expect(page.getByRole('heading', { name: `Vista previa: ${planilla}` })).toBeVisible()
}

async function confirmar(page: Page) {
  await page.getByRole('button', { name: 'Confirmar la importación' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sí, cargar' }).click()
  await expect(page.getByText('Importación confirmada.')).toBeVisible()
}

const conteo = (page: Page, nombre: string) =>
  page.getByLabel('Resumen de la planilla').locator('div').filter({ hasText: nombre }).locator('dd')

test(
  'sube la planilla de posiciones de un predio y la confirma: lo que no entra queda para revisar',
  { tag: '@H-SIS-15' },
  async ({ page }) => {
    await entrar(page, ROLES.sis)
    await enElMenu(page, 'Importación').click()
    await expect(page.getByRole('heading', { name: 'Herramienta de importación' })).toBeVisible()

    // Antes, los casos del sistema actual: las posiciones ubican vehículos que ya existen.
    const cargados = [rpNuevo(), rpNuevo()]
    await subirYConfirmar(page, 'Casos y vehículos', planillaDeCasos('casos-h-sis-15', cargados))
    await confirmar(page)

    const [primero = 0, segundo = 0] = cargados
    const posiciones = planillaDePosiciones('posiciones-h-sis-15', [
      { rp: primero, ...ZONA },
      { rp: segundo, ...ZONA },
      { rp: rpNuevo(), zona: ZONA_INVALIDA, sector: ZONA.sector },
      // Un RP que nunca se cargó: se ve recién al confirmar, y no corta la carga de los demás.
      { rp: rpNuevo(), ...ZONA },
    ])
    const planilla = 'Posiciones de los vehículos por sector'
    await subirYConfirmar(page, planilla, posiciones, PREDIO)
    await expect(page.getByText(posiciones.nombre)).toBeVisible()
    await expect(conteo(page, 'Para revisar')).toHaveText('1')
    await expect(page.getByText('«zona» no es válido: 1 fila')).toBeVisible()

    await confirmar(page)
    await expect(page.getByText('Cargada', { exact: true }).first()).toBeVisible()
    await expect(conteo(page, 'Cargadas')).toHaveText('2')
    await expect(conteo(page, 'Para revisar')).toHaveText('2')
    await page.getByRole('button', { name: 'Para revisar', exact: true }).click()
    const filas = page.getByRole('table', { name: 'Filas de la planilla' })
    await expect(filas).toContainText('se espera la letra de la zona')
    await expect(filas).toContainText('Ese RP no está cargado')
    await page.getByRole('button', { name: 'Cargadas', exact: true }).click()
    await expect(filas).toContainText(String(primero))
    await expect(filas).toContainText(String(segundo))
  },
)
