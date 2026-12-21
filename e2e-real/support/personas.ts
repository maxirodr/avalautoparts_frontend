import type { Page } from '@playwright/test'
import { expect } from './test'

export interface PersonaNueva {
  nombre: string
  usuario: string
  roles: string[]
  sucursales?: string[]
  area?: string
}

/** Da de alta por la pantalla de Usuarios. Deja abierta la pantalla con la confirmación. */
export async function darDeAlta(page: Page, persona: PersonaNueva): Promise<void> {
  await page.goto('./usuarios')
  await page.getByRole('button', { name: 'Dar de alta una persona' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Nombre').fill(persona.nombre)
  await ventana.getByLabel('Usuario').fill(persona.usuario)
  await ventana.getByLabel('Correo').fill(`${persona.usuario}@e2e.test`)
  if (persona.area !== undefined) {
    await ventana.getByLabel('Área').selectOption({ label: persona.area })
  }
  for (const nombre of [...(persona.sucursales ?? []), ...persona.roles]) {
    await ventana.getByRole('checkbox', { name: nombre, exact: true }).check()
  }
  await ventana.getByRole('button', { name: 'Dar de alta' }).click()
  await expect(page.getByText(`Se dio de alta a ${persona.nombre}.`)).toBeVisible()
}

export async function abrirFicha(page: Page, nombre: string): Promise<void> {
  await page.goto('./usuarios')
  await page.getByRole('button', { name: /^Todas/ }).click()
  await page.getByLabel('Buscar por nombre, usuario o correo').fill(nombre)
  await page.getByRole('link', { name: nombre }).click()
  await expect(page.getByRole('heading', { level: 1, name: nombre })).toBeVisible()
}
