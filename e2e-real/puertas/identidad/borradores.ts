import { z } from 'zod'
import { datos, salioBien, type Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import { ponerleAjuste, sacarleAjuste } from './ajustes.ts'
import { pedidor } from './autorizaciones.ts'
import { uuidDe } from './datos.ts'

const ALTA = 'alta_caso'
const RECEPCION = 'recepcion'
const PERMISO_DEL_ALTA = 'casos.crear'

const borrador = z.object({ clave: z.string(), version: z.number() }).nullable()
const borradores = z.array(z.object({ clave: z.string() }))

const ruta = (tipo: string, clave: string) => `/borradores/${tipo}/${clave}`
const guardar = (cliente: Cliente, tipo: string, clave: string, version = 0) =>
  cliente.put(ruta(tipo, clave), { payload: { marca: clave }, version })
const leer = async (cliente: Cliente, tipo: string, clave: string) =>
  datos(await cliente.get(ruta(tipo, clave)), borrador)

/** Un borrador a su nombre. A quien no puede cargarlo se le presta el permiso solo para eso. */
async function propio({ yo, mundo, usuario, conSesion, unico }: Contexto): Promise<string> {
  if (!conSesion) return ajeno({ mundo, unico })
  const uuid = await uuidDe(mundo, usuario)
  await ponerleAjuste(mundo, uuid, PERMISO_DEL_ALTA)
  try {
    datos(await guardar(yo, ALTA, unico), borrador)
  } finally {
    await sacarleAjuste(mundo, uuid, PERMISO_DEL_ALTA)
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
    const clave = await propio(contexto)
    return {
      hacer: async () => [await yo.borrar(ruta(ALTA, clave))],
      quedoHecho: async () =>
        (await leer(conSesion ? yo : await pedidor(mundo), ALTA, clave)) === null,
    }
  },
  'borrador-ajeno-ver': async (contexto) => {
    const clave = await ajeno(contexto)
    return {
      hacer: async () => [await contexto.yo.get(ruta(ALTA, clave))],
      trajo: ([respuesta]) => respuesta?.texto.includes(clave) === true,
    }
  },
  'borrador-ajeno-guardar': async (contexto) => {
    const { yo, mundo } = contexto
    const clave = await ajeno(contexto)
    return {
      // Con la versión que tiene el otro: si el sistema los mezclara, lo pisaría.
      hacer: async () => [await guardar(yo, ALTA, clave, 1)],
      quedoHecho: async () => (await leer(await pedidor(mundo), ALTA, clave))?.version !== 1,
    }
  },
  'borrador-ajeno-descartar': async (contexto) => {
    const { yo, mundo } = contexto
    const clave = await ajeno(contexto)
    return {
      hacer: async () => [await yo.borrar(ruta(ALTA, clave))],
      quedoHecho: async () => (await leer(await pedidor(mundo), ALTA, clave)) === null,
    }
  },
}
