import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { crearPersona } from '../../../scripts/puerta/personas.ts'
import { preparar } from '../identidad/datos.ts'
import { comoEstaba, correoSegunElAdministrador, suscripcion } from './propios.ts'

const plantilla = z.object({
  uuid: z.string(),
  tipo_aviso: z.string(),
  asunto: z.string(),
  cuerpo: z.string(),
  activo: z.boolean(),
})
const compania = z.object({
  id: z.number(),
  uuid: z.string(),
  tramitadores: z.array(z.object({ id: z.number(), uuid: z.string() })).default([]),
})
const grilla = z.object({
  tramitadores: z.array(z.object({ id: z.number(), avisos: z.array(z.string()) })),
})
const envios = z.array(z.object({ email: z.string() }))
/** El aviso que manda "Documentación recibida", uno de los pasos que se registran a mano. */
const AVISO = 'documentacion_recibida'

const persona = ({ mundo, unico }: Contexto) =>
  crearPersona(mundo, { usuario: `s${unico}`, roles: ['Vendedor'] })

const verSuscripcion =
  (tipo: string): Escenario =>
  ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get(`/avisos/suscripciones/${tipo}`)],
      trajo: ([respuesta]) =>
        respuesta !== undefined && suscripcion.safeParse(datos(respuesta, z.unknown())).success,
    })

const opciones = z.object({
  personas: z.array(z.object({ uuid: z.string(), nombre: z.string(), activo: z.boolean() })),
  roles: z.array(z.object({ uuid: z.string(), nombre: z.string(), activo: z.boolean() })),
})

/** A quién se puede elegir: nombres, nunca un correo. */
const verOpciones =
  (tipo: string): Escenario =>
  ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get(`/avisos/suscripciones/${tipo}/opciones`)],
      trajo: ([respuesta]) =>
        respuesta !== undefined &&
        !respuesta.texto.includes('@') &&
        datos(respuesta, opciones).personas.length > 0,
    })

/** Lee y deja como estaba quien configura ese aviso: sin su permiso, el escenario no se puede armar. */
const cambiarSuscripcion =
  (tipo: string, quienConfigura: string): Escenario =>
  async (contexto) => {
    const { yo, mundo } = contexto
    const { uuid } = await persona(contexto)
    const ruta = `/avisos/suscripciones/${tipo}`
    const leer = async () =>
      comoEstaba(datos(await (await mundo.como(quienConfigura)).get(ruta), suscripcion))
    const antes = await leer()
    return {
      hacer: async () => [await yo.put(ruta, { ...antes, personas: [...antes.personas, uuid] })],
      quedoHecho: async () => (await leer()).personas.includes(uuid),
      limpiar: async () => {
        datos(await (await mundo.como(quienConfigura)).put(ruta, antes), z.unknown())
      },
    }
  }

/** Una compañía nueva con un tramitador, cargada por Administración. */
export async function companiaNueva(mundo: Mundo, unico: string) {
  const administracion = await mundo.como('administracion')
  const razon = { razon_social: `Compañía de prueba ${unico}` }
  const { id, uuid } = datos(await administracion.post('/casos/companias', razon), compania)
  const email = `tramitador${unico}@e2e.test`
  const nuevo = { nombre: `Tramitador ${unico}`, email }
  const ruta = `/casos/companias/${uuid}`
  datos(await administracion.post(`${ruta}/tramitadores`, nuevo), z.unknown())
  const [tramitador] = datos(await administracion.get(ruta), compania).tramitadores
  if (tramitador === undefined) throw new Error('La compañía quedó sin tramitador.')
  const avisos = `/avisos/companias/${id}/tramitadores`
  const eleccion = { tramitadores: [{ id: tramitador.id, avisos: [AVISO] }] }
  return { id, uuid, email, tramitador, administracion, avisos, eleccion }
}

export const configurar: Escenarios = {
  'preferencias-ver': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/avisos/preferencias?per_page=100')],
      trajo: ([respuesta]) => respuesta?.texto.includes('Administración de Prueba') === true,
    }),
  'preferencias-cambiar': async (contexto) => {
    const { yo, mundo } = contexto
    const { uuid, usuario } = await persona(contexto)
    return {
      hacer: async () => [await yo.put(`/avisos/preferencias/${uuid}`, { recibir_email: true })],
      quedoHecho: () => correoSegunElAdministrador(mundo, usuario),
    }
  },
  'suscripcion-horario-ver': verSuscripcion('fuera_de_horario'),
  'suscripcion-horario-cambiar': cambiarSuscripcion('fuera_de_horario', 'sistema'),
  'suscripcion-horario-opciones': verOpciones('fuera_de_horario'),
  'suscripcion-facturas-ver': verSuscripcion('factura_faltante'),
  'suscripcion-facturas-opciones': verOpciones('factura_faltante'),
  // H-ADM-25: la configura Administración, con casos.pagos.
  'suscripcion-facturas-cambiar': cambiarSuscripcion('factura_faltante', 'administracion'),
  'plantillas-ver': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/avisos/plantillas')],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, z.array(plantilla)).length > 0,
    }),
  'plantillas-cambiar': async ({ yo, mundo, unico }) => {
    const leer = async () =>
      datos(await (await mundo.como('sistema')).get('/avisos/plantillas'), z.array(plantilla))
    const [una] = await leer()
    if (una === undefined) throw new Error('No hay ningún texto de aviso cargado.')
    const { uuid, asunto, cuerpo, activo } = una
    const ruta = `/avisos/plantillas/${uuid}`
    const nuevo = `Asunto ${unico}`
    return {
      hacer: async () => [await yo.put(ruta, { asunto: nuevo, cuerpo, activo })],
      quedoHecho: async () => (await leer()).some((otra) => otra.asunto === nuevo),
      limpiar: () => preparar(mundo, (s) => s.put(ruta, { asunto, cuerpo, activo })),
    }
  },
  'compania-tramitadores-ver': async ({ yo, mundo, unico }) => {
    const { avisos, tramitador } = await companiaNueva(mundo, unico)
    return {
      hacer: async () => [await yo.get(avisos)],
      trajo: ([respuesta]) =>
        respuesta !== undefined &&
        datos(respuesta, grilla).tramitadores.some(({ id }) => id === tramitador.id),
    }
  },
  'compania-tramitadores-cambiar': async ({ yo, mundo, unico }) => {
    const { avisos, eleccion, administracion } = await companiaNueva(mundo, unico)
    await conTextoActivo(mundo)
    return {
      hacer: async () => [await yo.put(avisos, eleccion)],
      quedoHecho: async () =>
        datos(await administracion.get(avisos), grilla).tramitadores.some((uno) =>
          uno.avisos.includes(AVISO),
        ),
    }
  },
  'compania-envios-ver': async ({ yo, mundo, unico }) => {
    const { id, uuid, email, avisos, eleccion, administracion } = await companiaNueva(mundo, unico)
    await conTextoActivo(mundo)
    datos(await administracion.put(avisos, eleccion), z.unknown())
    const caso = datos(
      await administracion.post('/casos', {
        tipo_caso: 'baja_04d',
        compania: uuid,
        vehiculo: { numero_chasis: `CHASIS${unico}`, anio: 2019 },
      }),
      z.object({ uuid: z.string() }),
    )
    datos(
      await administracion.post(`/casos/${caso.uuid}/movimientos`, { tipo: AVISO }),
      z.unknown(),
    )
    return {
      hacer: async () => [await yo.get(`/avisos/companias/${id}/envios`)],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, envios).some((envio) => envio.email === email),
    }
  },
}

/** Sin un texto encendido para ese paso no sale ningún aviso a la compañía. */
async function conTextoActivo(mundo: Mundo): Promise<void> {
  const sistema = await mundo.como('sistema')
  const textos = datos(await sistema.get('/avisos/plantillas'), z.array(plantilla))
  const texto = textos.find(({ tipo_aviso }) => tipo_aviso === AVISO)
  if (texto === undefined) throw new Error('No hay texto cargado para «Documentación recibida».')
  if (texto.activo) return
  const { uuid, asunto, cuerpo } = texto
  await preparar(mundo, (s) =>
    s.put(`/avisos/plantillas/${uuid}`, { asunto, cuerpo, activo: true }),
  )
}
