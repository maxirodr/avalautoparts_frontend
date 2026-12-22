import { z } from 'zod'
import { datos, salioBien, type Cliente, type Respuesta } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import { ponerleAjuste, sacarleAjuste } from './ajustes.ts'
import { PEDIDOR, pedidor } from './autorizaciones.ts'
import { uuidDe } from './datos.ts'

const ALTA = 'alta_caso'
const RECEPCION = 'recepcion'
const PERMISO: Record<string, string> = { [ALTA]: 'casos.crear', [RECEPCION]: 'predio.recibir' }
/** La carga de cada uno: el predio recibe; los demás dan de alta. */
const cargaDe = (usuario: string) => (['predio', 'multirol'].includes(usuario) ? RECEPCION : ALTA)

const borrador = z.object({ clave: z.string(), version: z.number() }).nullable()
const borradores = z.array(z.object({ clave: z.string() }))

const ruta = (tipo: string, clave: string) => `/borradores/${tipo}/${clave}`
const guardar = (cliente: Cliente, tipo: string, clave: string, version = 0) =>
  cliente.put(ruta(tipo, clave), { payload: { marca: clave }, version })
const leer = async (cliente: Cliente, tipo: string, clave: string) =>
  datos(await cliente.get(ruta(tipo, clave)), borrador)

/** Un borrador a su nombre. A quien no puede cargarlo se le presta el permiso solo para eso. */
async function propio(
  { yo, mundo, usuario, conSesion, unico }: Contexto,
  tipo = ALTA,
): Promise<string> {
  if (!conSesion) return ajeno({ mundo, unico })
  const permiso = PERMISO[tipo] ?? ''
  const uuid = await uuidDe(mundo, usuario)
  await ponerleAjuste(mundo, uuid, permiso)
  try {
    datos(await guardar(yo, tipo, unico), borrador)
  } finally {
    await sacarleAjuste(mundo, uuid, permiso)
  }
  return unico
}

/** Un borrador de otra persona, que lo sigue viendo ella sola. */
async function ajeno({ mundo, unico }: Pick<Contexto, 'mundo' | 'unico'>): Promise<string> {
  datos(await guardar(await pedidor(mundo), ALTA, unico), borrador)
  return unico
}

/** Guardar uno nuevo del tipo de carga que le toca a cada rol. */
const guardarNuevo =
  (tipo: string): Escenario =>
  ({ yo, unico }) =>
    Promise.resolve({
      hacer: async () => [await guardar(yo, tipo, unico)],
      quedoHecho: async () => {
        const respuesta = await yo.get(ruta(tipo, unico))
        return salioBien(respuesta) && datos(respuesta, borrador)?.clave === unico
      },
    })

export const misBorradores: Escenarios = {
  'borradores-listar': async (contexto) => {
    const clave = await propio(contexto)
    return {
      hacer: async () => [await contexto.yo.get('/borradores')],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, borradores).some((uno) => uno.clave === clave),
    }
  },
  'borrador-ver': async (contexto) => {
    const clave = await propio(contexto)
    return {
      hacer: async () => [await contexto.yo.get(ruta(ALTA, clave))],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, borrador)?.clave === clave,
    }
  },
  'borrador-guardar-recepcion': guardarNuevo(RECEPCION),
  'borrador-guardar-alta': guardarNuevo(ALTA),
  'borrador-descartar': async (contexto) => {
    const { yo, mundo, conSesion } = contexto
    const tipo = conSesion ? cargaDe(contexto.usuario) : ALTA
    const clave = await propio(contexto, tipo)
    return {
      hacer: async () => [await yo.borrar(ruta(tipo, clave))],
      quedoHecho: async () =>
        (await leer(conSesion ? yo : await pedidor(mundo), tipo, clave)) === null,
    }
  },
  'borrador-ajeno-ver': sobreElAjeno((yo, clave) => yo.get(ruta(ALTA, clave))),
  // Sin versión, como quien empieza: es el pedido que crea el propio.
  'borrador-ajeno-guardar': sobreElAjeno((yo, clave) =>
    yo.put(ruta(ALTA, clave), { payload: { marca: 'mío' }, version: 0 }),
  ),
  'borrador-ajeno-descartar': sobreElAjeno((yo, clave) => yo.borrar(ruta(ALTA, clave))),
}

const DEL_PEDIDOR = `select b.* from borradores b join users u on u.id = b.user_id
  where u.usuario = ? and b.tipo = ? and b.clave = ? order by b.id`

/** Otra persona ya tiene uno con el mismo tipo y la misma clave: se compara su fila en la base. */
function sobreElAjeno(pedir: (yo: Cliente, clave: string) => Promise<Respuesta>): Escenario {
  return async ({ yo, mundo, unico }) => {
    const contenido = `secreto de otra persona ${unico}`
    const suyo = await (
      await pedidor(mundo)
    ).put(ruta(ALTA, unico), {
      payload: { marca: contenido },
      version: 0,
    })
    datos(suyo, borrador)
    return {
      hacer: async () => [await pedir(yo, unico)],
      ajeno: { contenido, foto: () => mundo.enLaBase(DEL_PEDIDOR, [PEDIDOR, ALTA, unico]) },
    }
  }
}
