import { z } from 'zod'
import { datos, salioBien, type Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { crearPersona, ponerContrasena } from '../../../scripts/puerta/personas.ts'
import { franjaCerrada, matriz, preparar, rolDescartable, uuidDe } from '../identidad/datos.ts'
import { pedidor } from '../identidad/autorizaciones.ts'

const HORARIO = '/avisos/suscripciones/fuera_de_horario'
const ROL_CERRADO = 'Cerrado para avisar'
const referencias = z.array(z.object({ uuid: z.string() }))
export const suscripcion = z.object({
  personas: referencias,
  roles: referencias,
  permisos: z.array(z.object({ clave: z.string() })),
})
const bandeja = z.array(z.object({ uuid: z.string(), leido: z.boolean(), cuerpo: z.string() }))
const resumen = z.object({ no_leidos: z.number() })
const correo = z.object({ recibir_email: z.boolean() })

/** Lo que devuelve la pantalla, con la forma en que se vuelve a mandar. */
export const comoEstaba = (leida: z.infer<typeof suscripcion>) => ({
  personas: leida.personas.map(({ uuid }) => uuid),
  roles: leida.roles.map(({ uuid }) => uuid),
  permisos: leida.permisos.map(({ clave }) => clave),
})

/**
 * Le hace llegar un aviso de verdad: queda elegido para enterarse de los intentos fuera de horario
 * y alguien, que no es de los 12, intenta entrar con su horario cerrado.
 */
async function avisarle(mundo: Mundo, uuid: string, unico: string): Promise<string> {
  const sistema = await mundo.como('sistema')
  if (!(await matriz(mundo)).roles.some(({ nombre }) => nombre === ROL_CERRADO)) {
    const rol = await rolDescartable(mundo, { nombre: ROL_CERRADO })
    await preparar(mundo, (s) =>
      s.put(`/identidad/roles/${rol}/franja`, { franjas: franjaCerrada() }),
    )
  }
  const intruso = await crearPersona(mundo, { usuario: `intruso${unico}`, roles: [ROL_CERRADO] })
  await ponerContrasena(mundo, intruso.email)
  const antes = comoEstaba(datos(await sistema.get(HORARIO), suscripcion))
  await preparar(mundo, (s) => s.put(HORARIO, { personas: [uuid], roles: [], permisos: [] }))
  await mundo.entrar(mundo.anonimo(), intruso.usuario)
  await preparar(mundo, (s) => s.put(HORARIO, antes))
  return `Descartable ${intruso.usuario}`
}

const avisosDe = async (cliente: Cliente) =>
  datos(await cliente.get('/avisos?per_page=100'), bandeja)

/** El aviso que habla de esa persona, leído por su dueño. */
async function avisoSobre(cliente: Cliente, quien: string) {
  const aviso = (await avisosDe(cliente)).find(({ cuerpo }) => cuerpo.includes(quien))
  if (aviso === undefined) throw new Error('El aviso de prueba no le llegó a su dueño.')
  return aviso
}

const DUENO = 'pedidor'
const DESTINATARIOS = `select d.* from avisos_destinatarios d join avisos a on a.id = d.aviso_id
  where a.uuid = ? order by d.id`

/** Un aviso propio; quien no puede entrar prueba sobre el de otro, que tiene que seguir igual. */
async function propio({ yo, mundo, usuario, conSesion, unico }: Contexto) {
  const cliente = conSesion ? yo : await pedidor(mundo)
  const uuid = await uuidDe(mundo, conSesion ? usuario : DUENO)
  const quien = await avisarle(mundo, uuid, unico)
  return { cliente, quien, aviso: await avisoSobre(cliente, quien) }
}

const estaLeido = async (cliente: Cliente, quien: string) =>
  (await avisoSobre(cliente, quien)).leido

export const propios: Escenarios = {
  'avisos-listar': async (contexto) => {
    const { quien } = await propio(contexto)
    const ajeno = await avisarleAOtro(contexto)
    return {
      hacer: async () => [await contexto.yo.get('/avisos?per_page=100')],
      // Está el suyo y no el que le llegó a otra persona.
      trajo: ([respuesta]) =>
        respuesta?.texto.includes(quien) === true && !respuesta.texto.includes(ajeno.quien),
    }
  },
  'avisos-resumen': async (contexto) => {
    await propio(contexto)
    return {
      hacer: async () => [await contexto.yo.get('/avisos/resumen')],
      trajo: ([respuesta]) => respuesta !== undefined && datos(respuesta, resumen).no_leidos > 0,
    }
  },
  'aviso-leer': async (contexto) => {
    const { cliente, quien, aviso } = await propio(contexto)
    return {
      hacer: async () => [await contexto.yo.post(`/avisos/${aviso.uuid}/leido`)],
      quedoHecho: () => estaLeido(cliente, quien),
    }
  },
  'aviso-leer-ajeno': async (contexto) => {
    const { cliente, quien, aviso } = await avisarleAOtro(contexto)
    const leer = async (uuid: string) => [await contexto.yo.post(`/avisos/${uuid}/leido`)]
    return {
      hacer: () => leer(aviso.uuid),
      quedoHecho: () => estaLeido(cliente, quien),
      oculto: {
        id: aviso.uuid,
        con: leer,
        foto: () => contexto.mundo.enLaBase(DESTINATARIOS, [aviso.uuid]),
      },
    }
  },
  'avisos-leer-todos': async (contexto) => {
    const { cliente, quien } = await propio(contexto)
    const ajeno = contexto.conSesion ? await avisarleAOtro(contexto) : null
    return {
      hacer: async () => [await contexto.yo.post('/avisos/leidos')],
      quedoHecho: () => estaLeido(cliente, quien),
      ademas: async () =>
        ajeno !== null && (await estaLeido(ajeno.cliente, ajeno.quien))
          ? 'también marcó los avisos de otra persona'
          : null,
    }
  },
  'mi-correo-ver': async ({ yo, mundo, usuario }) => {
    const real = await correoSegunElAdministrador(mundo, usuario)
    return {
      hacer: async () => [await yo.get('/avisos/mi-correo')],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, correo).recibir_email === real,
    }
  },
  'mi-correo-cambiar': async ({ yo, mundo, usuario }) => {
    const antes = await correoSegunElAdministrador(mundo, usuario)
    return {
      hacer: async () => [await yo.put('/avisos/mi-correo', { recibir_email: !antes })],
      quedoHecho: async () => (await correoSegunElAdministrador(mundo, usuario)) !== antes,
      limpiar: async () => {
        const respuesta = await yo.put('/avisos/mi-correo', { recibir_email: antes })
        return salioBien(respuesta)
      },
    }
  },
}

/** Un aviso de otra persona. */
async function avisarleAOtro({ mundo, unico }: Contexto) {
  const cliente = await pedidor(mundo)
  const quien = await avisarle(mundo, await uuidDe(mundo, DUENO), `x${unico}`)
  return { cliente, quien, aviso: await avisoSobre(cliente, quien) }
}

const preferencias = z.array(z.object({ usuario: z.string(), recibir_email: z.boolean() }))

export async function correoSegunElAdministrador(mundo: Mundo, usuario: string): Promise<boolean> {
  const sistema = await mundo.como('sistema')
  for (let pagina = 1; ; pagina++) {
    const camino = `/avisos/preferencias?per_page=100&page=${pagina}`
    const personas = datos(await sistema.get(camino), preferencias)
    const una = personas.find((persona) => persona.usuario === usuario)
    if (una !== undefined) return una.recibir_email
    if (personas.length === 0) throw new Error(`${usuario} no está en las preferencias.`)
  }
}
