import { z } from 'zod'
import { datos, type Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'

/** Lo que siembra scripts/e2e-real/datos.php para Casos: todo inventado. */
export const COMPANIA = 'Aseguradora Ficticia'

const opciones = z.object({ marcas: z.array(z.object({ id: z.number(), nombre: z.string() })) })
const companias = z.array(z.object({ uuid: z.string(), razon_social: z.string() }))
const modelos = z.array(z.object({ id: z.number() }))
const ubicaciones = z.array(z.object({ uuid: z.string(), nombre: z.string() }))
export const casoSchema = z.object({
  uuid: z.string(),
  rp: z.number().nullable(),
  comentario: z.string().nullable().optional(),
  complicado: z.boolean(),
  anulacion: z.unknown().nullable().optional(),
  movimientos: z.array(z.object({ tipo: z.object({ valor: z.string() }) })).default([]),
  traslados: z
    .array(
      z.object({
        uuid: z.string(),
        tramos: z.array(z.object({ uuid: z.string(), salida_at: z.string().nullable() })),
      }),
    )
    .default([]),
})

export const administracion = (mundo: Mundo) => mundo.como('administracion')

export async function leerCaso(mundo: Mundo, uuid: string) {
  return datos(await (await administracion(mundo)).get(`/casos/${uuid}`), casoSchema)
}

/** Un dominio de prueba distinto en cada celda: ZZ + tres caracteres + ZZ. */
export const dominioDe = (unico: string) =>
  `ZZ${(parseInt(unico.replaceAll(/[^0-9a-z]/g, '').slice(-6), 36) % 1000).toString().padStart(3, '0')}ZZ`

/** Lo que manda la pantalla de alta, con la compañía y la marca sembradas. */
export async function fichaNueva(mundo: Mundo, unico: string, tipo = 'baja_04d') {
  const yo = await administracion(mundo)
  const { marcas } = datos(await yo.get('/casos/opciones'), opciones)
  const compania = datos(await yo.get('/casos/companias?per_page=100'), companias).find(
    ({ razon_social }) => razon_social === COMPANIA,
  )
  const marca = marcas[0]
  if (compania === undefined || marca === undefined) throw new Error('Faltan los datos sembrados.')
  const [modelo] = datos(await yo.get(`/casos/marcas/${marca.id}/modelos`), modelos)
  return {
    tipo_caso: tipo,
    compania: compania.uuid,
    numero_siniestro: `SIN-${unico}`.slice(0, 40),
    vehiculo: { dominio: dominioDe(unico), marca_id: marca.id, modelo_id: modelo?.id ?? null },
    comentario: `Puerta ${unico}`,
  }
}

/** Un caso dado de alta por Administración: cada celda trabaja sobre el suyo. */
export async function casoNuevo(mundo: Mundo, unico: string, tipo = 'baja_04d'): Promise<string> {
  const yo = await administracion(mundo)
  return datos(await yo.post('/casos', await fichaNueva(mundo, unico, tipo)), casoSchema).uuid
}

/** Dos lugares del predio, para mover vehículos. */
export async function dosLugares(mundo: Mundo): Promise<[string, string]> {
  const lista = datos(await (await administracion(mundo)).get('/predio/ubicaciones'), ubicaciones)
  const [uno, otro] = lista
  if (uno === undefined || otro === undefined) throw new Error('Hacen falta dos ubicaciones.')
  return [uno.uuid, otro.uuid]
}

/** Un traslado pedido para el caso, con su primer tramo sin salir. */
export async function trasladoPedido(mundo: Mundo, caso: string) {
  const [origen, destino] = await dosLugares(mundo)
  const yo = await administracion(mundo)
  const viaje = { origen, destino, grua_propia: true }
  datos(await yo.post(`/casos/${caso}/traslados`, viaje), z.unknown())
  const [traslado] = (await leerCaso(mundo, caso)).traslados
  const tramo = traslado?.tramos[0]
  if (traslado === undefined || tramo === undefined) throw new Error('El traslado no quedó.')
  return { traslado: traslado.uuid, tramo: tramo.uuid, origen, destino }
}

/** Un PDF mínimo, para las cargas que piden comprobante. */
export function conPapel(campos: Record<string, string>, nombre = 'comprobante'): FormData {
  const formulario = new FormData()
  for (const [clave, valor] of Object.entries(campos)) formulario.append(clave, valor)
  const pdf = '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'
  formulario.append(nombre, new Blob([pdf], { type: 'application/pdf' }), 'papel.pdf')
  return formulario
}

export const hoy = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format()

export const trae = (texto: string) => (respuestas: { texto: string }[]) =>
  respuestas.some((respuesta) => respuesta.texto.includes(texto))

export type { Cliente }

const lugaresLibres = z.array(
  z.object({ sectores: z.array(z.object({ uuid: z.string(), lleno: z.boolean() })) }),
)

/** Un vehículo que el predio recibió sin caso: queda «por identificar» hasta que se complete. */
export async function porIdentificar(mundo: Mundo, unico: string): Promise<string> {
  const predio = await mundo.como('predio')
  const predios = datos(await predio.get('/predio/lugares-libres'), lugaresLibres)
  const sector = predios.flatMap(({ sectores }) => sectores).find(({ lleno }) => !lleno)
  if (sector === undefined) throw new Error('No hay ningún sector libre para recibir.')
  const uuid = crypto.randomUUID()
  const recibido = { uuid, sector_uuid: sector.uuid, dominio: dominioDe(unico) }
  datos(await predio.post('/predio/vehiculos-por-identificar', recibido), z.unknown())
  const bandeja = z.array(z.object({ uuid: z.string(), dominio: z.string().nullable() }))
  const camino = `/casos?buscar=${dominioDe(unico)}&estado[]=por_identificar`
  const [caso] = datos(await (await administracion(mundo)).get(camino), bandeja)
  if (caso === undefined)
    throw new Error('El vehículo recibido no apareció como caso por identificar.')
  return caso.uuid
}
