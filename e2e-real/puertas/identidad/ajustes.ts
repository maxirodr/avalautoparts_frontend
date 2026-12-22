import type { Contexto, Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import { crearPersona } from '../../../scripts/puerta/personas.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { CASO_COMPLICADO, ficha, preparar, uuidDe } from './datos.ts'

const MOTIVO = 'Prueba de la puerta'
const ruta = (uuid: string, clave: string) => `/identidad/usuarios/${uuid}/ajustes/${clave}`

const tieneAlguno = async (mundo: Mundo, uuid: string, claves: string[]) =>
  (await ficha(mundo, uuid)).ajustes.some(({ clave }) => claves.includes(clave))

export const ponerleAjuste = (mundo: Mundo, uuid: string, clave: string) =>
  preparar(mundo, (s) => s.put(ruta(uuid, clave), { efecto: 'concede', motivo: MOTIVO }))
export const sacarleAjuste = (mundo: Mundo, uuid: string, clave: string) =>
  preparar(mundo, (s) => s.borrar(ruta(uuid, clave)))

/** Sin roles: así ningún permiso le viene por otro lado. */
const alguienSinRol = ({ mundo, unico }: Contexto, area?: string) =>
  crearPersona(mundo, {
    usuario: `a${unico}`,
    roles: [],
    ...(area === undefined ? {} : { area }),
  })

const AJUSTES = `select a.* from user_permiso_ajuste a join users u on u.id = a.user_id
  where u.uuid = ? order by a.permiso_id`

export const ajustar =
  (claves: string[], area?: string): Escenario =>
  async (contexto) => {
    const { yo, mundo } = contexto
    const { uuid } = await alguienSinRol(contexto, area)
    const fotoDeAjustes = () => mundo.enLaBase(AJUSTES, [uuid])
    return {
      hacer: () => ajustarTodas(yo, uuid, claves),
      quedoHecho: () => tieneAlguno(mundo, uuid, claves),
      oculto: { id: uuid, con: (id) => ajustarTodas(yo, id, claves), foto: fotoDeAjustes },
    }
  }

async function ajustarTodas(yo: Contexto['yo'], uuid: string, claves: string[]) {
  const respuestas = []
  for (const clave of claves) {
    respuestas.push(await yo.put(ruta(uuid, clave), { efecto: 'concede', motivo: MOTIVO }))
  }
  return respuestas
}

export const sacarAjuste =
  (claves: string[], area?: string): Escenario =>
  async (contexto) => {
    const { yo, mundo } = contexto
    const { uuid } = await alguienSinRol(contexto, area)
    for (const clave of claves) await ponerleAjuste(mundo, uuid, clave)
    return {
      hacer: async () => {
        const respuestas = []
        for (const clave of claves) respuestas.push(await yo.borrar(ruta(uuid, clave)))
        return respuestas
      },
      quedoHecho: async () => {
        const { ajustes } = await ficha(mundo, uuid)
        return ajustes.length < claves.length
      },
    }
  }

export const ajustarse =
  (clave: string): Escenario =>
  async ({ yo, mundo, usuario }) => {
    const uuid = await uuidDe(mundo, usuario)
    return {
      hacer: () => ajustarTodas(yo, uuid, [clave]),
      quedoHecho: () => tieneAlguno(mundo, uuid, [clave]),
      limpiar: () => sacarleAjuste(mundo, uuid, clave),
    }
  }

export const ajustes: Escenarios = {
  'ajuste-poner': ajustar(['casos.ver']),
  'ajuste-sacar': sacarAjuste(['casos.ver']),
  'ajuste-propio': ajustarse('casos.ver'),
  'ajuste-protegido-poner': ajustar(CASO_COMPLICADO),
  'ajuste-protegido-sacar': sacarAjuste(CASO_COMPLICADO),
  'ajuste-ultimo-admin': async ({ yo, mundo }) => {
    const uuid = await uuidDe(mundo, 'sistema')
    const clave = 'identidad.administrar_todo'
    return {
      hacer: async () => [await yo.put(ruta(uuid, clave), { efecto: 'quita', motivo: MOTIVO })],
      quedoHecho: () => tieneAlguno(mundo, uuid, [clave]),
    }
  },
}
