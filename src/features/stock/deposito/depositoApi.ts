import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import type { Conservacion } from '../api/stockApi'

const habilitacionSchema = z.enum(['no_aplica', 'pendiente', 'autorizada', 'habilitada'])

/** Una pieza tal como la ve el depósito: con su oblea, si el trámite ya deja pegarla. */
export const piezaDeDepositoSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  rp: z.number().nullable(),
  caso_uuid: z.string().nullable(),
  vehiculo: z.string().nullable(),
  con_documentacion: z.boolean(),
  identificacion: z.string(),
  habilitacion: habilitacionSchema,
  paso_tramite: z.string().nullable(),
  oblea: z
    .object({
      numero: z.string(),
      pegada: z.boolean(),
      perdida: z.boolean(),
      se_puede_pegar: z.boolean(),
    })
    .nullable(),
  situacion: z.string(),
  recibida: z.boolean(),
  /** Siempre en palabras: «Ruta · Estante 7», el nombre del lugar o «En el vehículo». */
  donde: z.string(),
  estado_conservacion: z.string().nullable(),
  observacion: z.string().nullable(),
  solo_venta_directa: z.boolean(),
  fotos: z.number(),
})
export type PiezaDeDeposito = z.infer<typeof piezaDeDepositoSchema>

const loteSchema = z.object({
  caso_uuid: z.string(),
  rp: z.number(),
  piezas: z.array(piezaDeDepositoSchema),
})

const opcionesDeAltaSchema = z.object({
  caso_uuid: z.string(),
  rp: z.number(),
  vehiculo: z.string(),
  piezas: z.array(
    z.object({
      uuid: z.string(),
      nombre: z.string(),
      codigo: z.string().nullable(),
      /** Si administración la pidió con documentación para ese vehículo. */
      con_documentacion: z.boolean(),
      /** Cuántas de esa pieza ya tiene el vehículo en el stock. */
      en_stock: z.number(),
    }),
  ),
  estados: z.array(z.object({ valor: z.string(), etiqueta: z.string() })),
})
export type OpcionesDeAlta = z.infer<typeof opcionesDeAltaSchema>

const uuidSchema = z.object({ uuid: z.string() })
const enc = encodeURIComponent

export const fetchSueltas = (page: number) =>
  apiPage(`/stock/deposito/sueltas${queryString({ page })}`, { itemSchema: piezaDeDepositoSchema })

export const fetchLote = (rp: number) =>
  apiRequest(`/stock/deposito/lote${queryString({ rp })}`, { schema: loteSchema })

export const fetchPorUbicar = (deposito: string, page: number) =>
  apiPage(`/stock/deposito/${enc(deposito)}/por-ubicar${queryString({ page })}`, {
    itemSchema: piezaDeDepositoSchema,
  })

export const recibirPiezas = (deposito: string, piezas: readonly string[]) =>
  apiRequest(`/stock/deposito/${enc(deposito)}/recepciones`, {
    method: 'POST',
    body: { piezas },
    schema: z.object({ recibidas: z.number() }),
  })

export const pegarOblea = (pieza: string, codigo: string, uuid: string) =>
  apiRequest(`/stock/piezas/${enc(pieza)}/oblea`, {
    method: 'POST',
    body: { codigo, uuid },
    schema: z.object({ numero: z.string(), pegada: z.boolean() }),
  })

export const obleaPerdida = (pieza: string, motivo: string) =>
  apiRequest(`/stock/piezas/${enc(pieza)}/oblea/perdida`, {
    method: 'POST',
    body: { motivo },
    schema: uuidSchema,
  })

export const obleaCorregida = (pieza: string, motivo: string) =>
  apiRequest(`/stock/piezas/${enc(pieza)}/oblea/correccion`, {
    method: 'POST',
    body: { motivo },
    schema: uuidSchema,
  })

export interface Ubicacion {
  estanteria: string
  estado_conservacion: Conservacion | null
  observacion: string | null
}

export const ubicarPieza = (pieza: string, ubicacion: Ubicacion) =>
  apiRequest(`/stock/piezas/${enc(pieza)}/ubicacion`, {
    method: 'POST',
    body: ubicacion,
    schema: z.object({ uuid: z.string(), estanteria: z.string() }),
  })

export const fetchOpcionesDeAlta = (rp: number) =>
  apiRequest(`/stock/deposito/alta/opciones${queryString({ rp })}`, {
    schema: opcionesDeAltaSchema,
  })

export interface NuevaPieza {
  uuid: string
  rp: number
  pieza_catalogo: string
  estado_conservacion: string
  observacion: string | null
  estanteria: string | null
}

export const darDeAltaPieza = (deposito: string, pieza: NuevaPieza) =>
  apiRequest(`/stock/deposito/${enc(deposito)}/piezas`, {
    method: 'POST',
    body: pieza,
    schema: z.object({
      uuid: z.string(),
      nombre: z.string(),
      rp: z.number().nullable(),
      con_documentacion: z.boolean(),
      identificacion: z.string(),
      situacion: z.string(),
      donde: z.string(),
    }),
  })
