import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const texto = z.string().nullable()
const opcion = z.object({ valor: z.string(), etiqueta: z.string() })
export type Opcion = z.infer<typeof opcion>
const registro = z.object({ uuid: z.string(), fecha: z.string(), comprobante: texto })

const tramiteSchema = z.object({
  uuid: z.string(),
  momento: opcion,
  /** El que propone el sistema por el cambio de radicación; se puede corregir al cargarlo. */
  tipo: opcion,
  ente: texto,
  radicacion_anterior: texto,
  radicacion_nueva: texto,
  pendiente: z.boolean(),
  fecha: texto,
  comprobante: texto,
})
export type TramiteImpositivo = z.infer<typeof tramiteSchema>

const exencionSchema = z.object({
  estado: opcion,
  numero_tramite: texto,
  fecha_estimada: texto,
  expediente: texto,
  /** En centésimas de cuota: 700 son siete cuotas. `null`: nadie definió desde cuánto avisa. */
  avisa_hasta_centesimas: z.number().nullable(),
  avisa_hasta_propio: z.boolean(),
  suma_centesimas: z.number().nullable(),
  cierra: z.boolean().nullable(),
  pasos: z.array(z.object({ paso: opcion, fecha: z.string(), correo: texto })),
  cuotas: z.array(z.object({ cuota: z.string(), tipo: opcion, centesimas: z.number() })),
})
export type Exencion = z.infer<typeof exencionSchema>

const tenenciaSchema = z.object({
  uuid: z.string(),
  tipo: opcion,
  desde: z.string(),
  hasta: texto,
  seguros: z.array(
    z.object({
      uuid: z.string(),
      poliza: z.string(),
      importe: z.number(),
      vence_el: texto,
      comprobante: texto,
    }),
  ),
})
export type Tenencia = z.infer<typeof tenenciaSchema>

const cuotaSchema = z.object({
  uuid: z.string(),
  ente: opcion,
  periodo: z.string(),
  importe: z.number(),
  vence_el: z.string(),
  pagada: z.boolean(),
  pagada_el: texto,
  a_cargo_de: opcion,
  comprobante: texto,
})
export type CuotaDePatente = z.infer<typeof cuotaSchema>

export const expedienteSchema = z.object({
  caso: z.object({
    uuid: z.string(),
    rp: z.number().nullable(),
    dominio: texto,
    marca: texto,
    modelo: texto,
    anio: z.number().nullable(),
    variante: texto,
    complicado: z.boolean(),
  }),
  registro: texto,
  provincia_id: z.number().nullable(),
  registro_actual: texto,
  provincia_actual_id: z.number().nullable(),
  ente: opcion.nullable(),
  tipo_gestion: texto,
  lleva_factura: z.boolean().nullable(),
  factura_determinada: z.boolean(),
  deuda_patentes: z.number().nullable(),
  deuda_multas: z.number().nullable(),
  camino: opcion.nullable(),
  espera_desde: texto,
  espera_vence_el: texto,
  a_autofacturar: z.boolean(),
  venta: z.object({ comprador: texto, fecha: z.string(), comprobante: texto }).nullable(),
  denuncia_requerida: z.boolean().nullable(),
  denuncia: z.object({ fecha: z.string(), comprobante: texto }).nullable(),
  vuelve_a_la_baja: z.object({ cuando: z.string(), motivo: texto, quien: texto }).nullable(),
  cerrado_at: texto,
  transferencias: z.array(
    registro.omit({ comprobante: true }).extend({ tipo: opcion, comprador: texto, titulo: texto }),
  ),
  compras: z.array(registro.extend({ tipo: opcion, numero: z.string() })),
  tramites: z.array(tramiteSchema),
  exencion: exencionSchema.nullable(),
  tenencias: z.array(tenenciaSchema),
  cuotas: z.array(cuotaSchema),
  multas: z.array(registro.extend({ importe: z.number(), a_cargo_de: opcion })),
  costo_mantenimiento: z.object({ de_la_empresa: z.number(), del_cliente: z.number() }),
})
export type Expediente = z.infer<typeof expedienteSchema>

const pendienteSchema = opcion.extend({ cantidad: z.number() })
export type Pendiente = z.infer<typeof pendienteSchema>

const ruta = (caso: string, parte: string) => `/casos08/${encodeURIComponent(caso)}/${parte}`

export const fetchExpedientes = (pendiente: string, page: number) =>
  apiPage(`/casos08${queryString({ pendiente, page })}`, { itemSchema: expedienteSchema })
export const fetchPendientes = () =>
  apiRequest('/casos08/resumen', { schema: z.array(pendienteSchema) })
export const fetchExpediente = (caso: string) =>
  apiRequest(`/casos08/${encodeURIComponent(caso)}`, { schema: expedienteSchema })

export type Valor = string | number | boolean | File | null
export interface Registro {
  /** Lo que sigue al caso en la dirección: `venta`, `cuotas/{uuid}/pago`. */
  parte: string
  method?: 'POST' | 'PUT'
  valores: Record<string, Valor>
}

/** Toda carga devuelve el expediente entero. Con comprobante va como formulario; sin él, como JSON. */
export function registrar(caso: string, { parte, method = 'POST', valores }: Registro) {
  const conArchivo = Object.values(valores).some((valor) => valor instanceof File)
  return apiRequest(ruta(caso, parte), {
    method,
    body: conArchivo ? formularioDe(valores) : valores,
    schema: expedienteSchema,
  })
}

function formularioDe(valores: Record<string, Valor>): FormData {
  const form = new FormData()
  for (const [nombre, valor] of Object.entries(valores)) {
    if (valor !== null) form.append(nombre, valor instanceof File ? valor : String(valor))
  }
  return form
}

export interface ControlDeCuotas {
  avisa_hasta_centesimas: number | null
  cuotas: { cuota: string; tipo: string; centesimas: number | null }[]
}
export const controlarExencion = (caso: string, body: ControlDeCuotas) =>
  apiRequest(ruta(caso, 'exencion/cuotas'), { method: 'PUT', body, schema: expedienteSchema })
