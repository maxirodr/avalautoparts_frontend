import { z } from 'zod'
import { datos, salioBien } from './cliente.ts'
import type { Mundo } from './mundo.ts'
import { ADMINISTRADOR_DE_AREA } from './usuarios.ts'

const referencia = z.object({ uuid: z.string(), nombre: z.string() })
export type Referencia = z.infer<typeof referencia>

const opcionesSchema = z.object({
  areas: z.array(referencia),
  roles: z.array(referencia),
  sucursales: z.array(referencia),
  permisos: z.array(z.object({ clave: z.string(), protegido: z.boolean() })),
})
const personaSchema = z.object({ uuid: z.string(), nombre: z.string(), usuario: z.string() })

export const opcionesDePersonas = async (mundo: Mundo) =>
  datos(await (await mundo.como('sistema')).get('/identidad/usuarios/opciones'), opcionesSchema)

export function llamado(lista: Referencia[], nombre: string): string {
  const uno = lista.find((referencia) => referencia.nombre === nombre)
  if (uno === undefined) throw new Error(`No existe «${nombre}».`)
  return uno.uuid
}

export interface PersonaDescartable {
  uuid: string
  usuario: string
  email: string
}

/** Una persona nueva para usar en una sola celda, así ninguna toca a los usuarios de la puerta. */
export async function crearPersona(
  mundo: Mundo,
  { usuario, roles, area }: { usuario: string; roles: string[]; area?: string },
): Promise<PersonaDescartable> {
  const sistema = await mundo.como('sistema')
  const opciones = await opcionesDePersonas(mundo)
  const email = `${usuario}@e2e.test`
  const respuesta = await sistema.post('/identidad/usuarios', {
    nombre: `Descartable ${usuario}`,
    usuario,
    email,
    area: area === undefined ? null : llamado(opciones.areas, area),
    roles: roles.map((rol) => llamado(opciones.roles, rol)),
    sucursales: [],
  })
  return { uuid: datos(respuesta, personaSchema).uuid, usuario, email }
}

/** El token del último correo de recuperación que le llegó a esa persona. */
export async function pedirToken(mundo: Mundo, email: string): Promise<string> {
  datos(await mundo.anonimo().post('/identidad/contrasena/olvido', { email }), z.unknown())
  const token = ultimoToken(mundo, email)
  if (token === null) throw new Error(`No llegó el correo para elegir contraseña a ${email}.`)
  return token
}

export function ultimoToken(mundo: Mundo, email: string): string | null {
  const enlaces = [...mundo.correo().matchAll(/href="([^"]*recuperar-contrasena\?[^"]*)"/g)]
    .map(([, enlace = '']) => new URL(enlace.replaceAll('&amp;', '&')).searchParams)
    .filter((parametros) => parametros.get('email') === email)
  return enlaces.at(-1)?.get('token') ?? null
}

/** Le elige la contraseña de la corrida, por el mismo camino que usa una persona real. */
export async function ponerContrasena(
  mundo: Mundo,
  email: string,
  password: string = mundo.password,
): Promise<void> {
  const token = await pedirToken(mundo, email)
  const cuerpo = { email, token, password, password_confirmation: password }
  datos(await mundo.anonimo().post('/identidad/contrasena/restablecer', cuerpo), z.unknown())
}

export const AREA_DEL_ADMINISTRADOR = 'Facturación'

/** El backend no lo siembra: alguien de Facturación nombrado administrador de esa área. */
export async function crearAdministradorDeArea(mundo: Mundo): Promise<void> {
  // Ya está si se reusa la base.
  if (salioBien(await mundo.entrar(mundo.anonimo(), ADMINISTRADOR_DE_AREA))) return
  const sistema = await mundo.como('sistema')
  const persona = await crearPersona(mundo, {
    usuario: ADMINISTRADOR_DE_AREA,
    roles: ['Facturación'],
    area: AREA_DEL_ADMINISTRADOR,
  })
  const areas = datos(await sistema.get('/identidad/areas'), z.array(referencia))
  const uuid = llamado(areas, AREA_DEL_ADMINISTRADOR)
  const nombrar = { personas: [persona.uuid] }
  datos(await sistema.put(`/identidad/areas/${uuid}/administradores`, nombrar), z.unknown())
  await ponerContrasena(mundo, persona.email)
}
