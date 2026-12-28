import { z } from 'zod'
import { downloadFile } from '@/shared/api/downloadFile'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { consultaDeCasos, type FiltrosDeCasos } from './casosApi'
import { companiaRefSchema, estadoSchema, opcionSchema } from './comunes'

const texto = z.string().nullable()

export const facturaSchema = z.object({
  uuid: z.string(),
  compania: companiaRefSchema.nullable(),
  emisor: texto,
  tipo_comprobante: z.string(),
  numero: z.string(),
  fecha: z.string(),
  importe_total: z.number(),
  saldo: z.number(),
  pagada: z.boolean(),
  sin_detalle: z.boolean(),
  url: texto,
  vehiculos: z.array(
    z.object({
      uuid: z.string(),
      rp: z.number().nullable(),
      dominio: texto,
      importe: z.number().nullable(),
    }),
  ),
})
export type Factura = z.infer<typeof facturaSchema>

/** La plata del vehículo. El servidor la manda solo a quien puede ver el costo. */
export const plataSchema = z.object({
  costo: z.number().nullable(),
  costo_usd: z.number().nullable(),
  fecha_pago: texto,
  cotizacion: z
    .object({
      fecha: z.string(),
      compra: z.string(),
      venta: z.string(),
      promedio: z.string(),
      origen: texto,
    })
    .nullable(),
  /** El costo está en dólares y todavía falta la cotización para pasarlo a pesos. */
  cotizacion_pendiente: z.boolean(),
  estado_pago: estadoSchema,
  facturas: z.array(facturaSchema),
  gastos: z.array(
    z.object({
      uuid: z.string(),
      tipo: opcionSchema,
      concepto: z.string(),
      importe: z.number(),
      fecha: z.string(),
      url: texto,
    }),
  ),
  /** Los gastos cargados más lo que costaron los traslados. */
  gastos_total: z.number(),
})
export type Plata = z.infer<typeof plataSchema>

/** `null` si el servidor no la mandó: quien mira no puede ver el costo. */
export const plataDe = (ficha: object): Plata | null => plataSchema.safeParse(ficha).data ?? null

const ordenSchema = z.object({
  uuid: z.string(),
  numero: z.number(),
  compania: companiaRefSchema.nullable(),
  fecha: z.string(),
  importe_total: z.number(),
  medio: z.string(),
  url: texto,
  facturas: z.array(
    z.object({
      uuid: z.string(),
      tipo_comprobante: z.string(),
      numero: z.string(),
      importe: z.number(),
      vehiculos: z.array(z.object({ uuid: z.string(), rp: z.number().nullable(), dominio: texto })),
    }),
  ),
})
export type OrdenDePago = z.infer<typeof ordenSchema>

export interface CostoPedido {
  costo: number | null
  costo_usd: number | null
  fecha_pago: string | null
  estado_pago: string
  cotizacion_manual: { compra: string; venta: string } | null
}
export interface GastoPedido {
  tipo: string
  concepto: string
  importe: number
  fecha: string
  comprobante: File | null
}
export interface FacturaPedida {
  compania: string | null
  emisor: string | null
  tipo_comprobante: string
  numero: string
  fecha: string
  importe_total: number
  sin_detalle: boolean
  casos: { caso: string; importe: number | null }[]
  imagen: File | null
}
export interface OrdenPedida {
  uuid: string
  facturas: { factura: string; importe: number | null }[]
  fecha: string
  medio: string
  comprobante: File | null
}
export interface FiltrosDeFacturas {
  impagas?: number
  buscar?: string
  page?: number
}

const delCaso = (caso: string, parte: string) => `/casos/${encodeURIComponent(caso)}/${parte}`
/** Estas rutas contestan la ficha entera: la pantalla la vuelve a pedir, acá alcanza con el aviso. */
const ficha = z.object({ uuid: z.string() })

/** Lo vacío no se manda: un formulario con archivo no sabe decir «nada». */
function formulario(campos: Record<string, string | number | File | null>): FormData {
  const form = new FormData()
  for (const [nombre, valor] of Object.entries(campos)) {
    if (valor !== null) form.append(nombre, valor instanceof File ? valor : String(valor))
  }
  return form
}

export const guardarCosto = (caso: string, costo: CostoPedido) => {
  // En dólares, el costo en pesos lo calcula el servidor: no se manda.
  const { costo: enPesos, cotizacion_manual, ...resto } = costo
  return apiRequest(delCaso(caso, 'costo'), {
    method: 'PUT',
    body: {
      ...resto,
      ...(costo.costo_usd === null ? { costo: enPesos } : {}),
      ...(cotizacion_manual === null ? {} : { cotizacion_manual }),
    },
    schema: ficha,
  })
}
export const agregarGasto = (caso: string, { comprobante, ...gasto }: GastoPedido) =>
  apiRequest(delCaso(caso, 'gastos'), {
    method: 'POST',
    body: formulario({ ...gasto, comprobante }),
    schema: ficha,
  })
export const quitarGasto = (caso: string, gasto: string) =>
  apiRequest(delCaso(caso, `gastos/${encodeURIComponent(gasto)}`), {
    method: 'DELETE',
    schema: ficha,
  })

export const fetchFacturas = (filtros: FiltrosDeFacturas) =>
  apiPage(`/casos/facturas${queryString({ ...filtros })}`, { itemSchema: facturaSchema })
export function guardarFactura(uuid: string | null, factura: FacturaPedida) {
  const { casos, imagen, sin_detalle, ...datos } = factura
  const form = formulario({ ...datos, sin_detalle: sin_detalle ? 1 : 0, imagen })
  casos.forEach(({ caso, importe }, i) => {
    form.append(`casos[${i}][caso]`, caso)
    if (importe !== null) form.append(`casos[${i}][importe]`, String(importe))
  })
  // PHP no lee archivos en un PUT: se manda como POST diciendo que es un PUT.
  if (uuid !== null) form.append('_method', 'PUT')
  return apiRequest(
    uuid === null ? '/casos/facturas' : `/casos/facturas/${encodeURIComponent(uuid)}`,
    { method: 'POST', body: form, schema: facturaSchema },
  )
}

export const fetchOrdenes = (page: number) =>
  apiPage(`/casos/ordenes-pago?page=${page}`, { itemSchema: ordenSchema })
export function confirmarOrden({ facturas, comprobante, ...orden }: OrdenPedida) {
  const form = formulario({ ...orden, comprobante })
  facturas.forEach(({ factura, importe }, i) => {
    form.append(`facturas[${i}][factura]`, factura)
    if (importe !== null) form.append(`facturas[${i}][importe]`, String(importe))
  })
  return apiRequest('/casos/ordenes-pago', { method: 'POST', body: form, schema: ordenSchema })
}

/** El listado con la plata, en Excel y con los filtros de la bandeja. */
export const exportarCasos = (filtros: FiltrosDeCasos) =>
  downloadFile(`/casos/exportar${consultaDeCasos({ ...filtros, page: 1 })}`, 'vehiculos.xlsx')
