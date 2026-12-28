import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { ficha, uuidDe } from './datos.ts'

const yoMismo = z.object({ usuario: z.string() })
const acceso = z.object({ clave: z.string(), nombre: z.string() })
const inicio = z.object({ accesos: z.array(acceso) })

export const perfil: Escenarios = {
  me: ({ yo, usuario }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/identidad/me')],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, yoMismo).usuario === usuario,
    }),
  // Ni de más ni de menos: cada acceso que el catálogo le da por sus permisos, en orden y hasta 4.
  inicio: async ({ yo, mundo, usuario, conSesion }) => {
    const debidos = conSesion ? await accesosDebidos(mundo, usuario) : []
    let trajo = 0
    return {
      hacer: async () => [await yo.get('/identidad/inicio')],
      trajo: ([respuesta]) => {
        if (respuesta === undefined) return false
        const claves = datos(respuesta, inicio).accesos.map(({ clave }) => clave)
        trajo = claves.length
        // Un inicio sin accesos no trajo nada: a quien le toca «vacio» no le cuenta como efecto.
        return claves.length > 0 && claves.join() === debidos.join()
      },
      nota: () => `trajo ${trajo} accesos; le tocan ${debidos.length}`,
    }
  },
}

const ACCESOS_MAX = 4
const catalogo = z.array(
  z.object({ clave: z.string(), modulo: z.string(), permisos: z.array(z.string()) }),
)
type Acceso = z.infer<typeof catalogo>[number]

/** Lo que le corresponde según el catálogo y sus permisos, leídos en su ficha por otro lado. */
async function accesosDebidos(mundo: Mundo, usuario: string): Promise<string[]> {
  const { permisos } = await ficha(mundo, await uuidDe(mundo, usuario))
  const accesos = catalogo.parse(JSON.parse(mundo.catalogoDeInicio()))
  return losQueEntran(
    accesos.filter((acceso) => acceso.permisos.some((permiso) => permisos.includes(permiso))),
  ).map(({ clave }) => clave)
}

/**
 * Si sobran, entra primero uno de cada módulo y después el segundo de los que ya tienen uno; se
 * muestran en el orden del catálogo (DH-30).
 */
export function losQueEntran<T extends Pick<Acceso, 'modulo'>>(accesos: T[]): T[] {
  if (accesos.length <= ACCESOS_MAX) return accesos
  const vistos = new Map<string, number>()
  const turnos = accesos.map(({ modulo }) => {
    const turno = (vistos.get(modulo) ?? 0) + 1
    vistos.set(modulo, turno)
    return turno
  })
  const elegidos = accesos
    .map((_, indice) => indice)
    .sort((a, b) => (turnos[a] ?? 0) - (turnos[b] ?? 0) || a - b)
    .slice(0, ACCESOS_MAX)
    .sort((a, b) => a - b)
  return elegidos.flatMap((indice) => accesos[indice] ?? [])
}
