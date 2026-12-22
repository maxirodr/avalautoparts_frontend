import { z } from 'zod'
import { datos, type Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { preparar } from './datos.ts'

const parametros = z.array(z.object({ clave: z.string(), valor: z.unknown() }))
const etiquetas = z.array(
  z.object({ id: z.number(), etiqueta: z.string(), color: z.string().nullable() }),
)
/** Cuántas horas dura la sesión: se cambia y se repone sin que ninguna se corte. */
const CLAVE = 'identidad.sesion.horas_turno'

const comoSistema = async <T>(mundo: Mundo, camino: string, esquema: z.ZodType<T>) =>
  datos(await (await mundo.como('sistema')).get(camino), esquema)

async function valorDe(mundo: Mundo): Promise<unknown> {
  const parametro = (await comoSistema(mundo, '/parametros', parametros)).find(
    ({ clave }) => clave === CLAVE,
  )
  if (parametro === undefined) throw new Error(`No existe el valor ${CLAVE}.`)
  return parametro.valor
}

export const valores: Escenarios = {
  'parametros-ver': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/parametros')],
      trajo: ([respuesta]) => respuesta?.texto.includes(CLAVE) === true,
    }),
  'parametros-cambiar': async ({ yo, mundo }) => {
    const antes = await valorDe(mundo)
    const nuevo = antes === 11 ? 12 : 11
    const poner = (cliente: Cliente, valor: unknown) =>
      cliente.put(`/parametros/${CLAVE}`, { valor, motivo: 'Prueba de la puerta' })
    return {
      hacer: async () => [await poner(yo, nuevo)],
      quedoHecho: async () => (await valorDe(mundo)) === nuevo,
      limpiar: () => preparar(mundo, (s) => poner(s, antes)),
    }
  },
  'etiquetas-ver': async ({ yo, mundo }) => {
    const [una] = await comoSistema(mundo, '/etiquetas-estado', etiquetas)
    return {
      hacer: async () => [await yo.get('/etiquetas-estado')],
      trajo: ([respuesta]) =>
        una !== undefined &&
        respuesta !== undefined &&
        datos(respuesta, etiquetas).some(({ id }) => id === una.id),
    }
  },
  'etiquetas-cambiar': async ({ yo, mundo, unico }) => {
    const [una] = await comoSistema(mundo, '/etiquetas-estado', etiquetas)
    if (una === undefined) throw new Error('No hay ninguna palabra de estado cargada.')
    const { id, etiqueta, color } = una
    const palabra = `Palabra ${unico}`
    return {
      hacer: async () => [await yo.put(`/etiquetas-estado/${id}`, { etiqueta: palabra, color })],
      quedoHecho: async () =>
        (await comoSistema(mundo, '/etiquetas-estado', etiquetas)).some(
          (otra) => otra.id === id && otra.etiqueta === palabra,
        ),
      limpiar: () => preparar(mundo, (s) => s.put(`/etiquetas-estado/${id}`, { etiqueta, color })),
    }
  },
}
