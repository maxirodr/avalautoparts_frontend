import { readFileSync } from 'node:fs'
import type { RolDePrueba } from './roles'
import { conHistoria, enElMenu, entrar, expect, test } from './test'

/** El registro: ver los ingresos, filtrar por persona y bajar el Excel con lo filtrado. */
export function probarActividad(rol: RolDePrueba, historia: string): void {
  test(
    `${rol.usuario} consulta la actividad, filtra por persona y la exporta`,
    conHistoria(historia),
    async ({ page, browser }) => {
      const otroNavegador = await browser.newContext()
      const buscador = await otroNavegador.newPage()
      await entrar(buscador, { usuario: 'buscador', sucursal: 'Parque Industrial' })
      await expect(enElMenu(buscador, 'Inicio')).toBeVisible()
      await otroNavegador.close()

      await entrar(page, rol)
      await enElMenu(page, 'Actividad').click()
      await page.getByRole('button', { name: 'Ingresos al sistema' }).click()
      const tabla = page.getByRole('table', { name: 'Registro de actividad' })
      await expect(tabla.getByRole('row', { name: new RegExp(rol.nombre) }).first()).toBeVisible()

      await page.getByLabel('Persona').selectOption({ label: 'Buscador de Prueba' })
      await expect(tabla.getByRole('row', { name: new RegExp(rol.nombre) })).toHaveCount(0)
      const ingreso = tabla.getByRole('row', { name: /Buscador de Prueba/ }).first()
      await expect(ingreso).toContainText('Entró al sistema')
      await expect(ingreso).toContainText('Parque Industrial')
      await expect(ingreso).toContainText('Hecho')

      const bajando = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Exportar a Excel' }).click()
      const archivo = await bajando
      expect(archivo.suggestedFilename()).toMatch(/^registro-de-actividad-.+\.xlsx$/)
      // Un .xlsx es un zip: arranca con «PK».
      expect(
        readFileSync(await archivo.path())
          .subarray(0, 2)
          .toString(),
      ).toBe('PK')
    },
  )

  test(`${rol.usuario}: una fecha «hasta» anterior a «desde» se explica en el campo`, async ({
    page,
  }) => {
    await entrar(page, rol)
    await enElMenu(page, 'Actividad').click()
    await page.getByLabel('Desde').fill('2026-12-10')
    await page.getByLabel('Hasta').fill('2026-12-01')
    await expect(page.getByText('La fecha «hasta» no puede ser anterior a «desde».')).toBeVisible()
  })
}
