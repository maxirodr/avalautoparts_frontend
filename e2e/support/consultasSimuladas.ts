import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import {
  BUSCADORA,
  campo,
  campos,
  consulta,
  formulario,
  mensaje,
  VENDEDORA,
  type ConsultaSimulada,
} from './ordenesDatos'
import { dato, lista } from './respuestas'

type Mandados = { clave: string; body: unknown }[]
type Manejador = (route: Route, body: unknown) => Promise<void>

const regla = (route: Route, nombre: string, message: string) =>
  responder(route, 422, { message, errors: { regla: nombre } })

/**
 * Las consultas al buscador del servidor, simuladas: el hilo, la respuesta con foto (que cuenta los minutos),
 * la confirmación de la pieza sugerida y el cierre. `quien` es quien tiene la sesión en esa prueba.
 */
export function consultasSimuladas(
  mandados: Mandados,
  quien: { uuid: string; nombre: string },
  consultas: ConsultaSimulada[] = [consulta('consulta-1')],
): Record<string, Manejador> {
  const una = (route: Route) => {
    const uuid = /consultas\/([^/]+)/.exec(new URL(route.request().url()).pathname)?.[1]
    return consultas.find((c) => c.uuid === uuid)
  }
  const sobreUna =
    (accion: (c: ConsultaSimulada, route: Route, body: unknown) => Promise<void>): Manejador =>
    (route, body) => {
      const encontrada = una(route)
      return encontrada === undefined
        ? responder(route, 404, { message: 'No encontramos esa consulta.' })
        : accion(encontrada, route, body)
    }
  const mostrar = sobreUna((c, route) => dato(c)(route))
  const escribir = sobreUna((c, route, body) => {
    const enviado = formulario(body, 'texto')
    mandados.push({ clave: `POST /ordenes/consultas/${c.uuid}/mensajes`, body: enviado })
    if (c.estado === 'cerrada')
      return regla(route, 'consulta_cerrada', 'Esa consulta ya está cerrada.')
    const deBuscador = quien.uuid !== c.vendedor.uuid
    const texto = typeof enviado.texto === 'string' ? enviado.texto : null
    c.mensajes.push(
      mensaje(
        `mensaje-${c.mensajes.length + 1}`,
        quien,
        deBuscador,
        texto,
        enviado.conFoto === true,
      ),
    )
    if (deBuscador && c.estado === 'abierta') {
      Object.assign(c, {
        estado: 'respondida',
        buscador: BUSCADORA,
        minutos_de_respuesta: 26,
        respondida_at: new Date().toISOString(),
      })
    }
    return responder(route, 201, {
      data: c,
      message: deBuscador ? 'Respuesta enviada al vendedor.' : 'Mensaje enviado.',
    })
  })
  const cerrar = sobreUna((c, route) => {
    mandados.push({ clave: `POST /ordenes/consultas/${c.uuid}/cerrar`, body: null })
    Object.assign(c, { estado: 'cerrada', cerrada_at: new Date().toISOString() })
    return responder(route, 200, { data: c, message: 'Consulta cerrada.' })
  })
  const confirmar = sobreUna((c, route) => {
    mandados.push({ clave: `POST /ordenes/consultas/${c.uuid}/confirmar-pieza`, body: null })
    c.pieza = { ...c.pieza, a_confirmar: false }
    return responder(route, 200, { data: c, message: 'Pieza confirmada en el stock.' })
  })

  const manejadores: Record<string, Manejador> = {
    'GET /ordenes/consultas': (route) => {
      const estado = new URL(route.request().url()).searchParams.get('estado')
      const visibles = consultas.filter((c) => estado === null || c.estado === estado)
      return lista(visibles.map((c) => ({ ...c, mensajes: null })))(route)
    },
    // La que nace en la pantalla trae un uuid de verdad.
    'GET /ordenes/consultas/:uuid': mostrar,
    'POST /ordenes/consultas/:uuid/mensajes': escribir,
    'POST /ordenes/consultas/:uuid/cerrar': cerrar,
    'POST /ordenes/consultas': (route, body) => {
      const { uuid, ...resto } = campos(body)
      mandados.push({ clave: 'POST /ordenes/consultas', body: resto })
      const texto = String(campo(body, 'texto'))
      const nueva = consulta(String(uuid), {
        pregunta: texto,
        mensajes: [mensaje('mensaje-1', VENDEDORA, false, texto)],
      })
      consultas.push(nueva)
      return responder(route, 201, { data: nueva, message: 'Consulta enviada al buscador.' })
    },
  }
  for (const { uuid } of consultas) {
    manejadores[`GET /ordenes/consultas/${uuid}`] = mostrar
    manejadores[`POST /ordenes/consultas/${uuid}/mensajes`] = escribir
    manejadores[`POST /ordenes/consultas/${uuid}/cerrar`] = cerrar
    manejadores[`POST /ordenes/consultas/${uuid}/confirmar-pieza`] = confirmar
  }
  return manejadores
}
