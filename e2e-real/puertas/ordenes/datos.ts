import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { salioBien } from '../../../scripts/puerta/cliente.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como, PREDIO, recibido, ubicaciones, type Caso } from '../predio/datos.ts'

/** Del catálogo oficial: una pieza del desarme de exterior y una del de interior (dudas.md DN-87). */
const EXTERIOR = '0010'
const INTERIOR = '0060'
/** Donde se hace el desarme de interior en la puerta: lejos del predio donde se reciben los vehículos. */
const DONDE_EL_INTERIOR = 'La Loma'

const referencia = z.object({ uuid: z.string() })
const persona = z.object({ uuid: z.string(), nombre: z.string() })
const delCatalogo = z.object({
  piezas: z.array(z.object({ uuid: z.string(), codigo: z.string() })),
})

interface Terreno {
  exterior: string
  interior: string
}

/**
 * Los datos de prueba traen las ubicaciones sin funciones: acá el predio de la puerta pasa a hacer
 * el desarme de exterior y otra ubicación el de interior, como las deja el cliente desde Ubicaciones.
 */
async function armarTerreno(mundo: Mundo): Promise<Terreno> {
  const todas = await ubicaciones(mundo)
  for (const [nombre, funciones] of [
    [PREDIO, ['desarma_exterior']],
    [DONDE_EL_INTERIOR, ['desarma_interior']],
  ] as const) {
    const una = todas.find((ubicacion) => ubicacion.nombre === nombre)
    if (una === undefined) throw new Error(`No existe la ubicación ${nombre}.`)
    await como(
      mundo,
      'supervision',
      (c) => c.put(`/predio/ubicaciones/${una.uuid}`, { nombre, tipo: 'propia', funciones }),
      z.unknown(),
    )
  }
  const catalogo = await como(
    mundo,
    'administracion',
    (c) => c.get('/tramites/catalogo'),
    delCatalogo,
  )
  const pieza = (codigo: string) => {
    const una = catalogo.piezas.find((p) => p.codigo === codigo)
    if (una === undefined) throw new Error(`El catálogo no trae la pieza ${codigo}.`)
    return una.uuid
  }
  return { exterior: pieza(EXTERIOR), interior: pieza(INTERIOR) }
}

const armados = new WeakMap<Mundo, Promise<Terreno>>()

function terreno(mundo: Mundo): Promise<Terreno> {
  const ya = armados.get(mundo)
  if (ya !== undefined) return ya
  const nuevo = armarTerreno(mundo)
  armados.set(mundo, nuevo)
  return nuevo
}

const opciones = z.object({
  piezas: z.array(z.object({ uuid: z.string(), catalogo_uuid: z.string(), area: z.string() })),
})

export interface Vehiculo {
  caso: Caso
  /** La pieza del desarme de exterior: se desarma donde está el vehículo. */
  exterior: { uuid: string; catalogo: string }
  /** La del desarme de interior: el vehículo no está donde se hace, así que pide grúa. */
  interior: { uuid: string; catalogo: string }
}

/**
 * Un vehículo recién recibido en el predio de la puerta, con dos piezas sin documentación (la que
 * lleva documentación espera la autorización del trámite y taparía el permiso que se prueba).
 */
export async function vehiculoRecibido(mundo: Mundo, unico: string): Promise<Vehiculo> {
  const catalogo = await terreno(mundo)
  const caso = await como(
    mundo,
    'administracion',
    (c) =>
      c.post('/casos', {
        tipo_caso: 'ipv',
        variante_08: null,
        vehiculo: { numero_chasis: `CHASIS${unico}${randomUUID().slice(0, 6)}`, anio: 2019 },
        piezas_pedidas: [catalogo.exterior, catalogo.interior].map((pieza) => ({
          pieza,
          recuperable: false,
        })),
      }),
    z.object({ uuid: z.string(), rp: z.number() }),
  )
  await recibido(mundo, caso)
  const { piezas } = await como(
    mundo,
    'vendedor',
    (c) => c.get(`/ordenes/pedido/opciones?caso_uuid=${caso.uuid}`),
    opciones,
  )
  const de = (area: string) => {
    const una = piezas.find((pieza) => pieza.area === area)
    if (una === undefined) throw new Error(`El vehículo no quedó con una pieza de ${area}.`)
    return { uuid: una.uuid, catalogo: una.catalogo_uuid }
  }
  return { caso, exterior: de('exterior'), interior: de('interior') }
}

export const ordenSchema = z.object({
  uuid: z.string(),
  estado: z.string(),
  dirigida_a: persona.nullable(),
  asignada_a: persona.nullable(),
  movimiento: z.object({ uuid: z.string(), estado: z.string() }).nullable(),
})
export type Orden = z.infer<typeof ordenSchema>

/** La orden como la ve quien ve todas. */
export const orden = (mundo: Mundo, uuid: string) =>
  como(mundo, 'supervision', (c) => c.get(`/ordenes/${uuid}`), ordenSchema)

export async function existeLaOrden(mundo: Mundo, uuid: string): Promise<boolean> {
  return salioBien(await (await mundo.como('supervision')).get(`/ordenes/${uuid}`))
}

/** El vendedor pide el desarme de una pieza del vehículo. */
export async function ordenPedida(
  mundo: Mundo,
  vehiculo: Vehiculo,
  area: 'exterior' | 'interior' = 'exterior',
): Promise<Orden> {
  return como(
    mundo,
    'vendedor',
    (c) => c.post('/ordenes', { uuid: randomUUID(), pieza_uuid: vehiculo[area].uuid }),
    ordenSchema,
  )
}

/** Un vehículo recibido con una orden pedida sobre su pieza de exterior: le llega al predio. */
export async function ordenNueva(mundo: Mundo, unico: string) {
  const vehiculo = await vehiculoRecibido(mundo, unico)
  return { vehiculo, orden: await ordenPedida(mundo, vehiculo) }
}

/** Una orden que espera el auto, con su pedido a las grúas. */
export async function ordenQueEsperaElAuto(mundo: Mundo, unico: string) {
  const vehiculo = await vehiculoRecibido(mundo, unico)
  const pedida = await ordenPedida(mundo, vehiculo, 'interior')
  if (pedida.movimiento === null) throw new Error('La orden no generó el pedido a las grúas.')
  return { vehiculo, orden: pedida, movimiento: pedida.movimiento.uuid }
}

export const consultaSchema = z.object({
  uuid: z.string(),
  estado: z.string(),
  pieza: z.object({ uuid: z.string().nullable(), a_confirmar: z.boolean() }),
  mensajes: z.array(z.object({ texto: z.string().nullable() })).nullable(),
})

export const consulta = (mundo: Mundo, uuid: string) =>
  como(mundo, 'supervision', (c) => c.get(`/ordenes/consultas/${uuid}`), consultaSchema)

export const pedidoDeConsulta = (vehiculo: Vehiculo, texto: string) => ({
  uuid: randomUUID(),
  caso_uuid: vehiculo.caso.uuid,
  pieza_catalogo_uuid: vehiculo.exterior.catalogo,
  pieza_uuid: vehiculo.exterior.uuid,
  texto,
})

/** El vendedor le consulta al buscador por la pieza de exterior de un vehículo recién recibido. */
export async function consultaNueva(mundo: Mundo, unico: string) {
  const vehiculo = await vehiculoRecibido(mundo, unico)
  const texto = `¿Cómo está la pieza? ${unico}`
  const { uuid } = await como(
    mundo,
    'vendedor',
    (c) => c.post('/ordenes/consultas', pedidoDeConsulta(vehiculo, texto)),
    referencia,
  )
  return { vehiculo, uuid, texto }
}

export const personasQueDesarman = (mundo: Mundo) =>
  como(mundo, 'supervision', (c) => c.get('/ordenes/personas-que-desarman'), z.array(persona))
