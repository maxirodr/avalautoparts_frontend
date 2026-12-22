import { expect, type Page } from '@playwright/test'
import { z } from 'zod'

/**
 * Lo que la prueba arma por la API con la sesión de la página, para empezar donde empieza la historia:
 * el alta del caso es de otra pantalla y acá solo hace falta el trámite que abre.
 */
async function llamar<T>(
  page: Page,
  metodo: string,
  camino: string,
  esquema: z.ZodType<T>,
  cuerpo?: unknown,
): Promise<T> {
  if (page.url() === 'about:blank') await page.goto('./')
  // Desde la página: el navegador resuelve el host *.e2e.localhost y manda la cookie de la sesión.
  const cookies = await page.context().cookies()
  const xsrf = decodeURIComponent(cookies.find(({ name }) => name === 'XSRF-TOKEN')?.value ?? '')
  const { ok, texto } = await page.evaluate(
    async ({ metodo, url, cuerpo, xsrf }) => {
      const respuesta = await fetch(url, {
        method: metodo,
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-XSRF-TOKEN': xsrf,
        },
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      })
      return { ok: respuesta.ok, texto: await respuesta.text() }
    },
    { metodo, url: `/api/v1${camino}`, cuerpo, xsrf },
  )
  expect(ok, `${metodo} ${camino}: ${texto}`).toBe(true)
  return z.object({ data: esquema }).parse(JSON.parse(texto)).data
}

let vuelta = Math.floor(Math.random() * 600)

/** Un dominio inventado (ZZ, nunca uno real) para cada caso de la prueba. */
export const dominioDePrueba = () => `ZZ${String(++vuelta % 1000).padStart(3, '0')}PT`

export interface CasoDePrueba {
  uuid: string
  rp: number
  dominio: string
}

/** Un caso de baja en papel dado de alta por la API: abre solo su trámite. */
export async function casoDeBaja(
  page: Page,
  { tipo = 'baja_04d', motor = true }: { tipo?: string; motor?: boolean } = {},
): Promise<CasoDePrueba> {
  const dominio = dominioDePrueba()
  const vehiculo = {
    dominio,
    tipo_vehiculo: 'auto',
    numero_motor: motor ? `MOTORFICTICIO${String(vuelta)}` : null,
  }
  const caso = await llamar(
    page,
    'POST',
    '/casos',
    z.object({ uuid: z.string(), rp: z.number() }),
    {
      tipo_caso: tipo,
      vehiculo,
    },
  )
  return { uuid: caso.uuid, rp: caso.rp, dominio }
}

const piezaSchema = z.object({
  uuid: z.string(),
  codigo: z.string().nullable(),
  descripcion: z.string(),
  clase: z.string().nullable(),
  requiere_ingeniero: z.boolean(),
  pedida: z.boolean(),
})
export type PiezaDelCatalogo = z.infer<typeof piezaSchema>

export const catalogoDePiezas = async (page: Page) =>
  (await llamar(page, 'GET', '/tramites/catalogo', z.object({ piezas: z.array(piezaSchema) })))
    .piezas

/** Que se pidan esas piezas desde hoy: la lista del trámite solo admite las que se piden. */
export async function pedirPiezas(page: Page, codigos: string[]): Promise<PiezaDelCatalogo[]> {
  const piezas = await catalogoDePiezas(page)
  const elegidas = piezas.filter(({ codigo }) => codigos.includes(codigo ?? ''))
  const faltan = elegidas.filter(({ pedida }) => !pedida).map(({ uuid }) => uuid)
  if (faltan.length > 0) {
    await llamar(page, 'PUT', '/tramites/catalogo/pedidas', z.unknown(), {
      piezas: faltan,
      pedida: true,
    })
  }
  return elegidas
}

/** La ficha del trámite del caso, por su dirección. */
export async function abrirElTramite(page: Page, caso: CasoDePrueba): Promise<string> {
  const { uuid } = await llamar(
    page,
    'GET',
    `/tramites/casos/${caso.uuid}`,
    z.object({ uuid: z.string() }),
  )
  await page.goto(`./tramites/${uuid}`)
  await expect(page.getByRole('heading', { name: `Baja · RP ${String(caso.rp)}` })).toBeVisible()
  return uuid
}

export const PDF = {
  name: 'papel.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'),
}
