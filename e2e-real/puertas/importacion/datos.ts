import { z } from 'zod'
import { datos, salioBien, type Archivo, type Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como, PREDIO, sectores } from '../predio/datos.ts'
import {
  planillaDeCasos,
  planillaDePosiciones,
  planillaDeStock,
  planillaDeVentas,
  rpNuevo,
  ZONA_INVALIDA,
  CELDA_PELIGROSA,
} from './planillas.ts'

export const CORRIDAS = '/importacion/corridas'
export const VENTAS = '/importacion/ventas-pendientes'
export const RP = '/importacion/rp'
/** La zona de la puerta que arma `predio/datos.ts`: su sector 1 tiene lugar de sobra. */
export const ZONA_DE_LA_PUERTA = { zona: 'PU', sector: 1 }
/** Una pieza del catálogo oficial que coincide con una sola. */
export const PIEZA = 'Alternador'

const lugarSchema = z.object({ uuid: z.string(), nombre: z.string() })
export const tiposSchema = z.array(
  z.object({ tipo: z.string(), lugar: z.string().nullable(), lugares: z.array(lugarSchema) }),
)
export const corridaSchema = z.object({
  uuid: z.string(),
  archivo: z.string().nullable(),
  estado: z.string(),
  se_puede_confirmar: z.boolean(),
  filas: z.object({ total: z.number(), validas: z.number(), rechazadas: z.number() }),
})
export type Corrida = z.infer<typeof corridaSchema>
export const numeracionSchema = z.object({
  mayor_cargado: z.number().nullable(),
  siguiente: z.number(),
})
export const ventaSchema = z.object({
  uuid: z.string(),
  rp: z.number().nullable(),
  motivo: z.string().nullable(),
  candidatas: z.array(z.object({ uuid: z.string(), disponible: z.boolean() })),
})
export type VentaPendiente = z.infer<typeof ventaSchema>
const paginaSchema = z.object({
  data: z.array(ventaSchema),
  meta: z.object({ last_page: z.number() }),
})

/** Sube la planilla como la pantalla: el tipo, el lugar si hace falta y el archivo. */
export const subir = (
  cliente: Cliente,
  tipo: string,
  archivo: Archivo,
  campos: Record<string, string> = {},
) => cliente.subirFormulario(CORRIDAS, { tipo, ...campos }, archivo)

const tipos = (mundo: Mundo) =>
  como(mundo, 'sistema', (c) => c.get('/importacion/tipos'), tiposSchema)

/** El predio de la puerta, como lo ofrece la herramienta para las posiciones. */
export async function predioElegible(mundo: Mundo): Promise<string> {
  const posiciones = (await tipos(mundo)).find(({ tipo }) => tipo === 'posiciones_sector')
  const predio = posiciones?.lugares.find(({ nombre }) => nombre === PREDIO)
  if (predio === undefined)
    throw new Error(`La herramienta no ofrece ${PREDIO} para las posiciones.`)
  return predio.uuid
}

/** Un depósito de autopartes: los datos de prueba no traen ninguno, se arma uno si falta. */
async function depositoElegible(mundo: Mundo): Promise<string> {
  const deStock = async () =>
    (await tipos(mundo)).find(({ tipo }) => tipo === 'cero4d_stock')?.lugares[0]?.uuid
  const ya = await deStock()
  if (ya !== undefined) return ya
  await como(
    mundo,
    'supervision',
    (c) =>
      c.post('/predio/ubicaciones', {
        nombre: 'Depósito de la puerta',
        tipo: 'propia',
        funciones: ['guarda_autopartes'],
      }),
    z.unknown(),
  )
  const nuevo = await deStock()
  if (nuevo === undefined) throw new Error('La herramienta no ofrece ningún depósito.')
  return nuevo
}

export const subidaComoSistema = async (
  mundo: Mundo,
  tipo: string,
  archivo: Archivo,
  campos: Record<string, string> = {},
): Promise<Corrida> =>
  datos(await subir(await mundo.como('sistema'), tipo, archivo, campos), corridaSchema)

/** Sube y confirma como el Administrador del sistema; corta si alguna fila no entró. */
async function cargada(mundo: Mundo, tipo: string, archivo: Archivo, campos = {}) {
  const subida = await subidaComoSistema(mundo, tipo, archivo, campos)
  const hecha = await como(
    mundo,
    'sistema',
    (c) => c.post(`${CORRIDAS}/${subida.uuid}/aplicar`),
    corridaSchema,
  )
  if (hecha.estado !== 'aplicada' || hecha.filas.rechazadas > 0) {
    throw new Error(`La planilla ${archivo.nombre} no entró entera: ${JSON.stringify(hecha)}`)
  }
  return hecha
}

export const laCorrida = (mundo: Mundo, uuid: string) =>
  como(mundo, 'sistema', (c) => c.get(`${CORRIDAS}/${uuid}`), corridaSchema)

/** Cuántas filas de la corrida hay en ese estado, según el sistema. */
export async function filasEn(mundo: Mundo, uuid: string, estado: string): Promise<number> {
  const respuesta = await (
    await mundo.como('sistema')
  ).get(`${CORRIDAS}/${uuid}/filas?estado=${estado}`)
  if (!salioBien(respuesta)) throw new Error(`Las filas respondieron ${respuesta.codigo}.`)
  return z.object({ meta: z.object({ total: z.number() }) }).parse(JSON.parse(respuesta.texto)).meta
    .total
}

/** Casos migrados con RP nuevos, ya cargados. */
export async function casosCargados(
  mundo: Mundo,
  unico: string,
  cantidad: number,
): Promise<number[]> {
  const rps = Array.from({ length: cantidad }, rpNuevo)
  await cargada(mundo, 'cero4d_casos', planillaDeCasos(`casos-${unico}`, rps))
  return rps
}

/** Una planilla de posiciones subida y sin confirmar: una fila entra y otra queda para revisar. */
export async function posicionesSubidas(mundo: Mundo, unico: string, rp: number = rpNuevo()) {
  await sectores(mundo)
  const archivo = planillaDePosiciones(`posiciones-${unico}`, [
    { rp, ...ZONA_DE_LA_PUERTA },
    { rp: rpNuevo(), zona: ZONA_INVALIDA, sector: 1, dominio: CELDA_PELIGROSA },
  ])
  const corrida = await subidaComoSistema(mundo, 'posiciones_sector', archivo, {
    ubicacion: await predioElegible(mundo),
  })
  return { corrida, rp }
}

/** Todas las ventas sin descontar, página por página, como las ve el sistema. */
export async function pendientes(mundo: Mundo): Promise<VentaPendiente[]> {
  const sistema = await mundo.como('sistema')
  const todas: VentaPendiente[] = []
  for (let page = 1; ; page += 1) {
    const respuesta = await sistema.get(`${VENTAS}?per_page=100&page=${page}`)
    if (!salioBien(respuesta)) throw new Error(`Las ventas respondieron ${respuesta.codigo}.`)
    const { data, meta } = paginaSchema.parse(JSON.parse(respuesta.texto))
    todas.push(...data)
    if (page >= meta.last_page) return todas
  }
}

/**
 * Una venta del sistema viejo que coincide con dos piezas iguales del mismo RP (queda para elegir)
 * y otra que no coincide con ninguna, cargadas con la carga diaria.
 */
export async function ventasSinDescontar(mundo: Mundo, unico: string) {
  const [rp = 0] = await casosCargados(mundo, unico, 1)
  const ubicacion = await depositoElegible(mundo)
  await cargada(mundo, 'cero4d_stock', planillaDeStock(`stock-${unico}`, PIEZA, rp, 2), {
    ubicacion,
  })
  const sinPieza = rpNuevo()
  await cargada(
    mundo,
    'ventas_sistema_viejo',
    planillaDeVentas(`ventas-${unico}`, [
      { pieza: PIEZA, rp },
      { pieza: PIEZA, rp: sinPieza },
    ]),
  )
  const lista = await pendientes(mundo)
  const masDeUna = lista.find((venta) => venta.rp === rp)
  const ninguna = lista.find((venta) => venta.rp === sinPieza)
  if (masDeUna === undefined || ninguna === undefined) {
    throw new Error(`Las ventas de los RP ${rp} y ${sinPieza} no quedaron para resolver.`)
  }
  return { masDeUna, ninguna }
}
