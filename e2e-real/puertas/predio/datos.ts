import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import { datos, type Cliente, type Respuesta } from '../../../scripts/puerta/cliente.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'

export const PREDIO = 'Parque Industrial'
/** La zona de la puerta: grande, para que las recepciones de todas las celdas entren. */
const ZONA = 'PU'

/** Prepara o mira algo con la sesión de un usuario que puede: si no sale bien, corta. */
export async function como<T>(
  mundo: Mundo,
  usuario: string,
  hacer: (cliente: Cliente) => Promise<Respuesta>,
  esquema: z.ZodType<T>,
): Promise<T> {
  return datos(await hacer(await mundo.como(usuario)), esquema)
}

const referencia = z.object({ uuid: z.string() })
const casoSchema = z.object({ uuid: z.string(), rp: z.number() })
export type Caso = z.infer<typeof casoSchema>
const esperados = z.array(z.object({ piezas: z.array(referencia) }))

/** Las piezas que administración pide para un auto, tomadas de uno de los datos de prueba. */
async function piezasPedibles(mundo: Mundo): Promise<string[]> {
  const lista = await como(mundo, 'predio', (c) => c.get('/predio/vehiculos-esperados'), esperados)
  const conPiezas = lista.find(({ piezas }) => piezas.length > 0)
  if (conPiezas === undefined) throw new Error('Ningún vehículo esperado trae piezas.')
  return conPiezas.piezas.map(({ uuid }) => uuid)
}

/** Un vehículo por llegar, cargado por administración. El 08 no trae piezas. */
export async function casoNuevo(
  mundo: Mundo,
  unico: string,
  tipo: 'ipv' | 'formulario_08' = 'ipv',
): Promise<Caso> {
  const catalogo = tipo === 'ipv' ? await piezasPedibles(mundo) : []
  const piezas = catalogo.map((pieza) => ({ pieza, recuperable: true }))
  return como(
    mundo,
    'administracion',
    (c) =>
      c.post('/casos', {
        tipo_caso: tipo,
        variante_08: tipo === 'formulario_08' ? 'recupero_robo' : null,
        vehiculo: { numero_chasis: `CHASIS${unico}${randomUUID().slice(0, 6)}`, anio: 2019 },
        piezas_pedidas: piezas,
      }),
    casoSchema,
  )
}

const vehiculoSchema = z.object({
  uuid: z.string(),
  en_predio: z.boolean(),
  recepcion_uuid: z.string().nullable(),
  fotos: z.array(referencia),
})

/** El vehículo como lo encuentra quien recibe. */
export async function vehiculo(mundo: Mundo, caso: Caso) {
  const encontrados = await como(
    mundo,
    'predio',
    (c) => c.get(`/predio/vehiculos?buscar=${caso.rp}`),
    z.array(vehiculoSchema),
  )
  const suyo = encontrados.find(({ uuid }) => uuid === caso.uuid)
  if (suyo === undefined) throw new Error(`No se encuentra el RP ${caso.rp}.`)
  return suyo
}

export interface Sectores {
  libre: string
  otro: string
  lleno: string
}

const sectorSchema = z.object({ uuid: z.string(), numero: z.number().nullable() })
const zonaSchema = z.object({
  uuid: z.string(),
  letra: z.string(),
  sectores: z.array(sectorSchema),
})
const ubicacionSchema = z.object({ uuid: z.string(), nombre: z.string() })

export const ubicaciones = (mundo: Mundo) =>
  como(mundo, 'supervision', (c) => c.get('/predio/ubicaciones'), z.array(ubicacionSchema))
export const zonas = (mundo: Mundo, ubicacion: string) =>
  como(
    mundo,
    'supervision',
    (c) => c.get(`/predio/ubicaciones/${ubicacion}/zonas`),
    z.array(zonaSchema.extend({ tope: z.number() })),
  )

async function armarSectores(mundo: Mundo): Promise<Sectores> {
  const predio = (await ubicaciones(mundo)).find(({ nombre }) => nombre === PREDIO)
  if (predio === undefined) throw new Error(`No existe ${PREDIO}.`)
  let zona = (await zonas(mundo, predio.uuid)).find(({ letra }) => letra === ZONA)
  if (zona === undefined) {
    const nueva = await como(
      mundo,
      'supervision',
      (c) => c.post(`/predio/ubicaciones/${predio.uuid}/zonas`, { letra: ZONA, tope: 2000 }),
      referencia,
    )
    for (const [numero, tope] of [
      [1, 900],
      [2, 900],
      [3, 0],
    ]) {
      await como(
        mundo,
        'supervision',
        (c) => c.post(`/predio/zonas/${nueva.uuid}/sectores`, { numero, tope }),
        z.unknown(),
      )
    }
    zona = (await zonas(mundo, predio.uuid)).find(({ uuid }) => uuid === nueva.uuid)
  }
  const numero = (n: number) => {
    const sector = zona?.sectores.find((uno) => uno.numero === n)
    if (sector === undefined) throw new Error(`Falta el sector ${ZONA}-${n}.`)
    return sector.uuid
  }
  return { libre: numero(1), otro: numero(2), lleno: numero(3) }
}

const armados = new WeakMap<Mundo, Promise<Sectores>>()

/** Los sectores de la puerta, armados una vez por corrida. */
export function sectores(mundo: Mundo): Promise<Sectores> {
  const ya = armados.get(mundo)
  if (ya !== undefined) return ya
  const nuevos = armarSectores(mundo)
  armados.set(mundo, nuevos)
  return nuevos
}

export const RECEPCIONES = '/predio/recepciones'

/** Lo recibe quien recibe, sin marcar ninguna pieza: todas quedan sugeridas. */
export async function recibido(mundo: Mundo, caso: Caso, sector?: string): Promise<string> {
  const uuid = randomUUID()
  const lugar = sector ?? (await sectores(mundo)).libre
  await como(
    mundo,
    'predio',
    (c) => c.post(RECEPCIONES, { uuid, caso_uuid: caso.uuid, sector_uuid: lugar }),
    z.unknown(),
  )
  return uuid
}

const parados = z.array(referencia)

/** Está parado en ese sector, según lo que ve supervisión. */
export async function estaEn(mundo: Mundo, sector: string, caso: Caso): Promise<boolean> {
  const lista = await como(
    mundo,
    'supervision',
    (c) => c.get(`/predio/sectores/${sector}/vehiculos`),
    parados,
  )
  return lista.some(({ uuid }) => uuid === caso.uuid)
}

const FOTO = readFileSync(resolve(import.meta.dirname, '../../../public/icono-192.png'))

/** Una foto como la que saca el celular. */
export const subirFoto = (cliente: Cliente, camino: string) =>
  cliente.subir(camino, 'foto', new Blob([FOTO], { type: 'image/png' }), 'foto.png')

export const lista = <T>(respuesta: Respuesta | undefined, esquema: z.ZodType<T>): T[] =>
  respuesta === undefined ? [] : datos(respuesta, z.array(esquema))
