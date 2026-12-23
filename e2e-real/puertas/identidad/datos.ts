import { z } from 'zod'
import { datos, type Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import type { Contexto } from '../../../scripts/puerta/escenario.ts'
import { crearPersona, llamado, ponerContrasena } from '../../../scripts/puerta/personas.ts'

const referencia = z.object({ uuid: z.string(), nombre: z.string() })

export const fichaSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  usuario: z.string(),
  activo: z.boolean(),
  area: referencia.nullable(),
  roles: z.array(referencia),
  sucursales: z.array(referencia),
  ajustes: z.array(z.object({ clave: z.string(), efecto: z.string() })),
  permisos: z.array(z.string()),
})
export const matrizSchema = z.object({
  roles: z.array(
    referencia.extend({
      fijo: z.boolean(),
      franjas: z.unknown(),
      permisos: z.array(z.string()),
    }),
  ),
  permisos: z.array(
    z.object({
      clave: z.string(),
      tipo: z.string(),
      area: z.string(),
      protegido: z.boolean(),
    }),
  ),
})
export const areasSchema = z.array(referencia.extend({ administradores: z.array(referencia) }))
export const personasSchema = z.array(z.object({ uuid: z.string(), usuario: z.string() }))

export const ADMINISTRADOR = 'Administrador'
export const SOLO_LECTURA = 'Solo lectura'
export const CASO_COMPLICADO = ['casos.marcar_complicado', 'casos.levantar_complicado']

/** Lo que hay de verdad, leído por el administrador: así se comprueba lo que hizo otro. */
const leer = async <T>(mundo: Mundo, camino: string, esquema: z.ZodType<T>): Promise<T> =>
  datos(await (await mundo.como('sistema')).get(camino), esquema)

export const ficha = (mundo: Mundo, uuid: string) =>
  leer(mundo, `/identidad/usuarios/${uuid}`, fichaSchema)
export const matriz = (mundo: Mundo) => leer(mundo, '/identidad/matriz', matrizSchema)
export const areas = (mundo: Mundo) => leer(mundo, '/identidad/areas', areasSchema)

export async function buscarPersona(mundo: Mundo, usuario: string): Promise<string | null> {
  const camino = `/identidad/usuarios?per_page=100&buscar=${encodeURIComponent(usuario)}`
  const encontradas = await leer(mundo, camino, personasSchema)
  return encontradas.find((persona) => persona.usuario === usuario)?.uuid ?? null
}

export async function uuidDe(mundo: Mundo, usuario: string): Promise<string> {
  const uuid = await buscarPersona(mundo, usuario)
  if (uuid === null) throw new Error(`No existe la persona ${usuario}.`)
  return uuid
}

export async function rolLlamado(mundo: Mundo, nombre: string) {
  const rol = (await matriz(mundo)).roles.find((uno) => uno.nombre === nombre)
  if (rol === undefined) throw new Error(`No existe el rol ${nombre}.`)
  return rol
}

export const rolConUuid = async (mundo: Mundo, uuid: string) =>
  (await matriz(mundo)).roles.find((rol) => rol.uuid === uuid)

/** Hace algo como administrador para preparar o deshacer: si no sale bien, corta. */
export async function preparar(
  mundo: Mundo,
  hacer: (sistema: Cliente) => ReturnType<Cliente['get']>,
): Promise<void> {
  datos(await hacer(await mundo.como('sistema')), z.unknown())
}

interface RolNuevo {
  nombre: string
  permisos?: string[]
  fijo?: boolean
  basadoEn?: string
  /** El área del rol (por nombre). Sin esto, el rol no es de ninguna. */
  area?: string | undefined
}

/** Un rol sin personas para una sola celda. */
export async function rolDescartable(mundo: Mundo, nuevo: RolNuevo): Promise<string> {
  const { nombre, permisos, fijo, basadoEn, area } = nuevo
  const base = basadoEn === undefined ? [] : [(await rolLlamado(mundo, basadoEn)).uuid]
  const delArea = area === undefined ? {} : { area: await areaLlamada(mundo, area) }
  await preparar(mundo, (s) => s.post('/identidad/roles', { nombre, basado_en: base, ...delArea }))
  const { uuid } = await rolLlamado(mundo, nombre)
  if (permisos !== undefined) {
    const roles = [{ uuid, permisos }]
    await preparar(mundo, (s) => s.put('/identidad/matriz', { roles }))
  }
  if (fijo === true) await preparar(mundo, (s) => s.patch(`/identidad/roles/${uuid}`, { fijo }))
  return uuid
}

export async function areaLlamada(mundo: Mundo, nombre: string): Promise<string> {
  return llamado(await areas(mundo), nombre)
}

export const correoDe = (usuario: string) => `${usuario}@e2e.test`

const DIAS_LEJOS = 3
/** Una franja que ahora está cerrada, corra a la hora que corra: es otro día de la semana. */
export function franjaCerrada() {
  const hoy = new Date().getDay()
  return [{ dias: [((hoy + DIAS_LEJOS) % 7) + 1], desde: '03:00', hasta: '03:01' }]
}

/**
 * Otro administrador general mientras dura la celda, con un rol propio: hace falta para reabrirle
 * el horario al Administrador. Al soltarlo queda sin acceso y `sistema` vuelve a ser el único.
 */
export async function conRespaldo(mundo: Mundo, unico: string) {
  const usuario = `respaldo${unico}`
  await rolDescartable(mundo, { nombre: `Respaldo ${unico}`, basadoEn: ADMINISTRADOR })
  const persona = await crearPersona(mundo, { usuario, roles: [`Respaldo ${unico}`] })
  await ponerContrasena(mundo, persona.email)
  return {
    cliente: await mundo.sesionNueva(usuario),
    soltar: () =>
      preparar(mundo, (s) => s.patch(`/identidad/usuarios/${persona.uuid}`, { activo: false })),
  }
}

/** Una sesión aparte, para cerrarla sin tocar la compartida. Sin ella si no puede entrar. */
export const otraSesion = async ({ mundo, usuario, conSesion }: Contexto) =>
  conSesion ? mundo.sesionNueva(usuario) : mundo.anonimo()

/** Lo deja con esas sucursales y devuelve cómo volver a las que tenía. */
export async function conSucursales({ mundo, usuario }: Contexto, nombres: string[]) {
  const uuid = await uuidDe(mundo, usuario)
  const antes = (await ficha(mundo, uuid)).sucursales.map((sucursal) => sucursal.uuid)
  const poner = (sucursales: string[]) =>
    preparar(mundo, (s) => s.patch(`/identidad/usuarios/${uuid}`, { sucursales }))
  await poner(await Promise.all(nombres.map((nombre) => mundo.sucursal(nombre))))
  return () => poner(antes)
}
