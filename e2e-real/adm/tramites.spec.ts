import { planillaDelEnte, bloqueNuevo } from '../puertas/tramites/planillaFicticia'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'
import {
  abrirElTramite,
  catalogoDePiezas,
  casoDeBaja,
  pedirPiezas,
  PDF,
  type CasoDePrueba,
} from '../support/tramites'
import type { Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await entrar(page, ROLES.adm)
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible()
})

const boton = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** Arma la lista desde la ficha con esas piezas, tildándolas por su nombre en el catálogo. */
async function armarLista(page: Page, codigos: string[]) {
  const piezas = await pedirPiezas(page, codigos)
  await page.getByRole('link', { name: 'Armar la lista' }).click()
  for (const { codigo, descripcion } of piezas) {
    await page.getByRole('checkbox', { name: `${codigo ?? ''} · ${descripcion}` }).check()
  }
  await page.getByRole('button', { name: `Guardar la lista (${String(piezas.length)})` }).click()
  await expect(
    page.getByRole('heading', { name: `Piezas recuperables (${String(piezas.length)})` }),
  ).toBeVisible()
  return piezas
}

async function subirPapel(page: Page, nombre: string) {
  await page.getByRole('button', { name: `Subir: ${nombre}` }).click()
  await page.getByLabel('Archivo').setInputFiles(PDF)
  await boton(page, 'Subir').click()
  await expect(page.getByRole('link', { name: `Abrir: ${nombre}` })).toBeVisible()
}

async function enviarAlEnte(page: Page) {
  await boton(page, 'Ya está la documentación en Bahía Blanca').click()
  await boton(page, 'Registrar el envío al ente').click()
  await expect(boton(page, 'Registrar la aprobación')).toBeVisible()
}

async function tramiteEnviado(page: Page): Promise<CasoDePrueba> {
  const caso = await casoDeBaja(page)
  await abrirElTramite(page, caso)
  await armarLista(page, ['0080', '0230'])
  await enviarAlEnte(page)
  return caso
}

test(
  'arma la lista, la presenta, la manda, reitera por correo y registra la aprobación',
  { tag: ['@H-ADM-11', '@H-ADM-15', '@H-ADM-18'] },
  async ({ page }) => {
    const caso = await casoDeBaja(page)
    await abrirElTramite(page, caso)
    await armarLista(page, ['0080', '0230'])
    await subirPapel(page, 'Formulario de baja firmado y escaneado')
    await boton(page, 'Ya está la documentación en Bahía Blanca').click()
    await boton(page, 'Presentar la lista de piezas').click()
    await expect(page.getByText(/^Presentada .* ya no se cambia/)).toBeVisible()
    await boton(page, 'Registrar el envío al ente').click()

    await boton(page, 'Cargar el correo del registro').click()
    await page.getByLabel('Correo', { exact: true }).fill('registro@e2e.test')
    await boton(page, 'Guardar').click()
    await expect(page.getByText('Correo del registro: registro@e2e.test')).toBeVisible()

    await boton(page, 'Volver a mandar la planilla').click()
    await page
      .getByRole('dialog', { name: 'Antes de seguir' })
      .getByRole('button', { name: 'Sí, seguir' })
      .click()
    await expect(
      page.getByRole('region', { name: 'Reiterativo' }).getByText(/Último reenvío/),
    ).toBeVisible()

    await boton(page, 'Registrar la aprobación').click()
    await boton(page, 'Finalizar el trámite').click()
    await expect(boton(page, 'Registrar la aprobación')).toHaveCount(0)
  },
)

test(
  'sin la constancia del ingeniero pregunta antes de presentar, y sin el sí no presenta',
  { tag: '@H-ADM-12' },
  async ({ page }) => {
    const caso = await casoDeBaja(page)
    await abrirElTramite(page, caso)
    const piezas = await catalogoDePiezas(page)
    const delIngeniero = piezas.find((p) => p.requiere_ingeniero && p.clase === 'APC')?.codigo
    await armarLista(page, [delIngeniero ?? ''])
    await boton(page, 'Presentar la lista de piezas').click()
    const pregunta = page.getByRole('dialog', { name: 'Antes de seguir' })
    await expect(pregunta).toBeVisible()
    await pregunta.getByRole('button', { name: 'Cancelar' }).click()
    await expect(boton(page, 'Presentar la lista de piezas')).toBeVisible()
  },
)

test(
  'no presenta una pieza con número grabado si falta el número',
  { tag: '@H-ADM-13' },
  async ({ page }) => {
    const caso = await casoDeBaja(page, { motor: false })
    await abrirElTramite(page, caso)
    await armarLista(page, ['0200'])
    await boton(page, 'Presentar la lista de piezas').click()
    await expect(page.getByText(/^Falta el número grabado/)).toBeVisible()
    await expect(boton(page, 'Presentar la lista de piezas')).toBeVisible()
  },
)

test('importa la planilla del ente y asigna las obleas', { tag: '@H-ADM-14' }, async ({ page }) => {
  const caso = await tramiteEnviado(page)
  const planilla = planillaDelEnte('baja04d', caso.dominio, bloqueNuevo('baja04d'))
  await page.getByRole('link', { name: 'Importar la planilla del ente' }).click()
  await boton(page, 'Subir la planilla').click()
  await page.getByLabel('Archivo').setInputFiles({
    name: planilla.nombre,
    mimeType: planilla.tipo,
    buffer: planilla.contenido,
  })
  await boton(page, 'Subir').click()
  await page.getByRole('button', { name: /^Confirmar y asignar \d+ obleas$/ }).click()
  // La planilla de prueba trae renglones sin resolver: pregunta antes de cargar el resto.
  const pregunta = page.getByRole('dialog', { name: 'Antes de seguir' })
  await pregunta.getByRole('button', { name: 'Sí, seguir' }).click()
  await expect(page.getByText('Cargado').first()).toBeVisible()
})

test('sube el listado del día y carga la fecha de fin', { tag: '@H-ADM-19' }, async ({ page }) => {
  const caso = await tramiteEnviado(page)
  await page.goto('./tramites')
  await boton(page, 'Subir el listado del día').click()
  await page.getByLabel('Archivo').setInputFiles({
    name: 'listado.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`Dominio;Fecha de fin\n${caso.dominio};01/12/2026\n`),
  })
  await boton(page, 'Subir').click()
  await expect(page.getByRole('table', { name: 'Resultado del listado' })).toContainText(
    caso.dominio,
  )
})

test(
  'el vendedor pide urgente un trámite y se entera cuando se finaliza',
  { tag: ['@H-VEN-11', '@H-ADM-20'] },
  async ({ page, browser }) => {
    const caso = await tramiteEnviado(page)
    const otra = await browser.newContext({ baseURL: test.info().project.use.baseURL ?? '' })
    const vendedor = await otra.newPage()
    await entrar(vendedor, ROLES.ven)
    await expect(vendedor.getByRole('navigation', { name: 'Principal' })).toBeVisible()
    await vendedor.goto('./tramites/pedir-urgente')
    await vendedor.getByLabel('RP del vehículo').fill(String(caso.rp))
    await vendedor.getByRole('button', { name: 'Pedir urgente', exact: true }).click()
    await expect(vendedor.getByText(/^Le avisamos a administración/)).toBeVisible()

    await page.reload()
    await boton(page, 'Registrar la aprobación').click()
    await boton(page, 'Finalizar el trámite').click()
    await expect(boton(page, 'Registrar la aprobación')).toHaveCount(0)

    await vendedor.goto('./avisos')
    await expect(
      vendedor.getByText(`Ya está finalizado el trámite del RP ${String(caso.rp)}`),
    ).toBeVisible()
    await otra.close()
  },
)
