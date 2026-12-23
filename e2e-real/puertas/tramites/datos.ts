import { z } from 'zod'
import {
  datos,
  type Archivo,
  type Cliente,
  type Respuesta,
} from '../../../scripts/puerta/cliente.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'

/** Quien arma los trámites de cada celda: la que hace la baja todos los días. */
export const ADMINISTRACION = 'administracion'

export const administracion = (mundo: Mundo) => mundo.como(ADMINISTRACION)

/** Lo que tiene que salir bien para armar la celda: si no, corta diciendo qué pasó. */
export async function preparar(
  mundo: Mundo,
  hacer: (administracion: Cliente) => Promise<Respuesta>,
): Promise<unknown> {
  return datos(await hacer(await administracion(mundo)), z.unknown())
}

export const leer = async <T>(mundo: Mundo, camino: string, esquema: z.ZodType<T>): Promise<T> =>
  datos(await (await administracion(mundo)).get(camino), esquema)

export const PDF: Archivo = {
  nombre: 'papel.pdf',
  tipo: 'application/pdf',
  contenido: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'),
}

let vuelta = Math.floor(Math.random() * 600_000)
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Un número distinto en cada llamada de esta corrida. */
export const siguiente = () => (vuelta = (vuelta + 1) % 676_000)

/** Un dominio inventado (ZZ, nunca uno real), distinto en cada caso de la corrida. */
export function dominioNuevo(): string {
  const n = siguiente()
  const letras = `${LETRAS[Math.floor(n / 26_000)] ?? 'A'}${LETRAS[Math.floor(n / 1000) % 26] ?? 'A'}`
  return `ZZ${String(n % 1000).padStart(3, '0')}${letras}`
}

const casoSchema = z.object({ uuid: z.string(), rp: z.number() })

export interface CasoNuevo {
  uuid: string
  rp: number
  dominio: string
}

/** Un caso nuevo, dado de alta por Administración; el de baja abre solo su trámite. */
export async function casoNuevo(
  mundo: Mundo,
  {
    tipo = 'baja_04d',
    motor = true,
    variante08,
  }: { tipo?: string; motor?: boolean; variante08?: string } = {},
): Promise<CasoNuevo> {
  const dominio = dominioNuevo()
  const vehiculo = {
    dominio,
    tipo_vehiculo: 'auto',
    numero_motor: motor ? `MOTORFICTICIO${siguiente()}` : null,
  }
  const respuesta = await (
    await administracion(mundo)
  ).post('/casos', {
    tipo_caso: tipo,
    vehiculo,
    ...(variante08 === undefined ? {} : { variante_08: variante08 }),
  })
  return { ...datos(respuesta, casoSchema), dominio }
}

export const fichaSchema = z.object({
  uuid: z.string(),
  estado: z.string(),
  circuito: z.string(),
  documentacion_en_bahia_at: z.string().nullable(),
  enviado_at: z.string().nullable(),
  rechazo_motivo: z.string().nullable(),
  fecha_fin_tramite: z.string().nullable(),
  correo_registro: z.string().nullable(),
  reenvios: z.number(),
  ultimo_reenvio: z.object({ medio: z.string().nullable() }).nullable(),
  ingeniero: z.object({ anexo_emitido_at: z.string().nullable() }),
  lista: z.object({
    congelada_at: z.string().nullable(),
    piezas: z.array(z.object({ pieza_uuid: z.string(), codigo: z.string().nullable() })),
  }),
})
export type Ficha = z.infer<typeof fichaSchema>

export const ficha = (mundo: Mundo, tramite: string) =>
  leer(mundo, `/tramites/${tramite}`, fichaSchema)

export const tramiteDelCaso = async (mundo: Mundo, caso: string) =>
  (await leer(mundo, `/tramites/casos/${caso}`, fichaSchema.pick({ uuid: true }))).uuid

const catalogoSchema = z.object({
  piezas: z.array(
    z.object({
      uuid: z.string(),
      codigo: z.string().nullable(),
      clase: z.string().nullable(),
      requiere_ingeniero: z.boolean(),
      pedida: z.boolean(),
    }),
  ),
})

export const catalogo = async (mundo: Mundo) =>
  (await leer(mundo, '/tramites/catalogo', catalogoSchema)).piezas

/** Las piezas de esos códigos, pedidas desde hoy: la lista solo admite las que se piden. */
export async function piezasPedidas(mundo: Mundo, codigos: string[]): Promise<string[]> {
  const piezas = (await catalogo(mundo)).filter(({ codigo }) => codigos.includes(codigo ?? ''))
  const faltan = piezas.filter(({ pedida }) => !pedida).map(({ uuid }) => uuid)
  if (faltan.length > 0) {
    await preparar(mundo, (a) =>
      a.put('/tramites/catalogo/pedidas', { piezas: faltan, pedida: true }),
    )
  }
  return piezas.map(({ uuid }) => uuid)
}

/** Dos piezas de auto que la planilla ficticia del ente también trae. */
export const PIEZAS_SIMPLES = ['0080', '0230']

export interface TramiteNuevo {
  caso: CasoNuevo
  tramite: string
}

/** Un trámite de baja en papel con su lista de piezas armada. */
export async function tramiteArmado(
  mundo: Mundo,
  { codigos = PIEZAS_SIMPLES, tipo }: { codigos?: string[]; tipo?: string } = {},
): Promise<TramiteNuevo> {
  const caso = await casoNuevo(mundo, tipo === undefined ? {} : { tipo })
  const tramite = await tramiteDelCaso(mundo, caso.uuid)
  const piezas = (await piezasPedidas(mundo, codigos)).map((pieza_uuid) => ({
    pieza_uuid,
    numero_grabado: null,
  }))
  await preparar(mundo, (a) => a.put(`/tramites/${tramite}/piezas`, { piezas }))
  return { caso, tramite }
}

/** Ya mandado al ente: la documentación está en Bahía Blanca y la lista quedó presentada. */
export async function tramiteEnviado(
  mundo: Mundo,
  opciones: { codigos?: string[]; tipo?: string } = {},
): Promise<TramiteNuevo> {
  const nuevo = await tramiteArmado(mundo, opciones)
  await preparar(mundo, (a) => a.post(`/tramites/${nuevo.tramite}/documentacion-en-bahia`))
  await preparar(mundo, (a) => a.post(`/tramites/${nuevo.tramite}/enviar`, { confirmar: true }))
  return nuevo
}

/** Un papel del caso, subido por Administración. */
export const subirPapel = (mundo: Mundo, caso: string, tipo: string) =>
  preparar(mundo, (a) => a.subirFormulario(`/casos/${caso}/documentos`, { tipo }, PDF))

export const estadoDe = async (mundo: Mundo, tramite: string) =>
  (await ficha(mundo, tramite)).estado
