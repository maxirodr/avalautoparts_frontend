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
    // El 08 pide su variante (recupero de robo o pago por diferencia).
    ...(tipo === 'formulario_08' ? { variante_08: 'recupero_robo' } : {}),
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

/**
 * Un traslado pedido para el caso, con su primer tramo sin salir. Con parada, el primer tramo
 * termina en un lugar intermedio: al llegar, el traslado sigue en curso y espera el siguiente.
 */
export async function trasladoPedido(mundo: Mundo, caso: string, conParada = false) {
  const lista = datos(await (await administracion(mundo)).get('/predio/ubicaciones'), ubicaciones)
  const [origen, destino, parada] = lista.map(({ uuid }) => uuid)
  if (origen === undefined || destino === undefined) throw new Error('Hacen falta dos ubicaciones.')
  if (conParada && parada === undefined) throw new Error('Hacen falta tres ubicaciones.')
  const yo = await administracion(mundo)
  const viaje = {
    origen,
    destino,
    grua_propia: true,
    ...(conParada ? { primera_parada: parada } : {}),
  }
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
  z.object({
    uuid: z.string(),
    sectores: z.array(z.object({ uuid: z.string(), lleno: z.boolean() })),
  }),
)

/** Un vehículo que el predio recibió sin caso: queda «por identificar» hasta que se complete. */
/**
 * Con el predio lleno por las celdas anteriores, Supervisión (que configura el predio) suma un
 * sector provisorio: no tiene tope y no se llena con la zona. Solo en la base de este runner.
 */
async function sectorProvisorio(mundo: Mundo, unico: string) {
  const supervision = await mundo.como('supervision')
  const lugares = datos(await supervision.get('/predio/ubicaciones'), ubicaciones)
  const zonas = z.array(z.object({ uuid: z.string() }))
  let zona: { uuid: string } | undefined
  for (const { uuid } of lugares) {
    zona ??= datos(await supervision.get(`/predio/ubicaciones/${uuid}/zonas`), zonas)[0]
  }
  // La base de la puerta trae ubicaciones sin zonas: la primera vez se arma una, como lo haría Supervisión.
  const [predio] = lugares
  if (zona === undefined && predio !== undefined) {
    const nueva = { letra: 'PU', nombre: 'Puerta', tope: null }
    const creada = await supervision.post(`/predio/ubicaciones/${predio.uuid}/zonas`, nueva)
    zona = creada.codigo === 201 ? datos(creada, z.object({ uuid: z.string() })) : undefined
    zona ??= datos(await supervision.get(`/predio/ubicaciones/${predio.uuid}/zonas`), zonas)[0]
  }
  if (zona === undefined) throw new Error('No hay dónde armar un lugar provisorio.')
  const provisorio = { es_provisorio: true, nombre: `Puerta ${unico}`.slice(0, 40) }
  const creado = await supervision.post(`/predio/zonas/${zona.uuid}/sectores`, provisorio)
  return datos(creado, z.object({ uuid: z.string() })).uuid
}

export async function porIdentificar(mundo: Mundo, unico: string): Promise<string> {
  const predio = await mundo.como('predio')
  const predios = datos(await predio.get('/predio/lugares-libres'), lugaresLibres)
  const libre = predios.flatMap(({ sectores }) => sectores).find(({ lleno }) => !lleno)
  const sector = libre?.uuid ?? (await sectorProvisorio(mundo, unico))
  const uuid = crypto.randomUUID()
  const recibido = { uuid, sector_uuid: sector, dominio: dominioDe(unico) }
  datos(await predio.post('/predio/vehiculos-por-identificar', recibido), z.unknown())
  const bandeja = z.array(z.object({ uuid: z.string(), dominio: z.string().nullable() }))
  const camino = `/casos?buscar=${dominioDe(unico)}&estado[]=por_identificar`
  const [caso] = datos(await (await administracion(mundo)).get(camino), bandeja)
  if (caso === undefined)
    throw new Error('El vehículo recibido no apareció como caso por identificar.')
  return caso.uuid
}

/** Un transporte en uso para las bateas, que lo exigen: el primero, o uno nuevo. */
export async function unTransporte(mundo: Mundo): Promise<string> {
  const admin = await administracion(mundo)
  const lista = z.array(z.object({ uuid: z.string() }))
  const [hay] = datos(await admin.get('/casos/transportes?per_page=1'), lista)
  if (hay !== undefined) return hay.uuid
  const nuevo = { razon_social: 'Transporte de la puerta', propio: false }
  return datos(await admin.post('/casos/transportes', nuevo), z.object({ uuid: z.string() })).uuid
}
