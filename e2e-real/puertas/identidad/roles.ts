import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import {
  ADMINISTRADOR,
  CASO_COMPLICADO,
  matriz,
  matrizSchema,
  rolConUuid,
  rolDescartable,
  rolLlamado,
  SOLO_LECTURA,
} from './datos.ts'

const MATRIZ = '/identidad/matriz'
const ESCRITURA = 'casos.crear'
const ADMINISTRAR_TODO = 'identidad.administrar_todo'

const permisosDe = async (mundo: Mundo, uuid: string) =>
  (await rolConUuid(mundo, uuid))?.permisos ?? []

export const verMatriz: Escenario = ({ yo }) =>
  Promise.resolve({
    hacer: async () => [await yo.get(MATRIZ)],
    trajo: ([respuesta]) =>
      respuesta !== undefined && datos(respuesta, matrizSchema).roles.length > 0,
  })

/** Tildarle esos permisos a un rol recién creado, que no es fijo. */
export const tildar =
  (elegir: (mundo: Mundo) => Promise<string[]>): Escenario =>
  async ({ yo, mundo, unico }) => {
    const permisos = await elegir(mundo)
    const uuid = await rolDescartable(mundo, { nombre: `Rol ${unico}` })
    return {
      hacer: async () => [await yo.put(MATRIZ, { roles: [{ uuid, permisos }] })],
      quedoHecho: async () => (await permisosDe(mundo, uuid)).length > 0,
    }
  }

export const crearRol =
  (basadoEn: (mundo: Mundo, unico: string) => Promise<string[]>): Escenario =>
  async ({ yo, mundo, unico }) => {
    const nombre = `Rol nuevo ${unico}`
    const cuerpo = { nombre, basado_en: await basadoEn(mundo, unico) }
    return {
      hacer: async () => [await yo.post('/identidad/roles', cuerpo)],
      quedoHecho: async () => (await matriz(mundo)).roles.some((rol) => rol.nombre === nombre),
    }
  }

const renombrar =
  (fijo: boolean): Escenario =>
  async ({ yo, mundo, unico }) => {
    const uuid = await rolDescartable(mundo, { nombre: `Rol ${unico}`, fijo })
    const nombre = `Renombrado ${unico}`
    return {
      hacer: async () => [await yo.patch(`/identidad/roles/${uuid}`, { nombre })],
      quedoHecho: async () => (await rolConUuid(mundo, uuid))?.nombre === nombre,
    }
  }

const borrar =
  (fijo: boolean): Escenario =>
  async ({ yo, mundo, unico }) => {
    const uuid = await rolDescartable(mundo, { nombre: `Rol ${unico}`, fijo })
    return {
      hacer: async () => [await yo.borrar(`/identidad/roles/${uuid}`)],
      quedoHecho: async () => (await rolConUuid(mundo, uuid)) === undefined,
    }
  }

export const ponerFranja: Escenario = async ({ yo, mundo, unico }) => {
  const uuid = await rolDescartable(mundo, { nombre: `Rol ${unico}` })
  const franjas = [{ dias: [1, 2, 3, 4, 5], desde: '08:00', hasta: '18:00' }]
  return {
    hacer: async () => [await yo.put(`/identidad/roles/${uuid}/franja`, { franjas })],
    quedoHecho: async () =>
      JSON.stringify((await rolConUuid(mundo, uuid))?.franjas ?? null).includes('08:00'),
  }
}

export const roles: Escenarios = {
  'matriz-ver': verMatriz,
  'matriz-cambiar': tildar(() => Promise.resolve(['casos.ver'])),
  'matriz-protegido': tildar(() => Promise.resolve(CASO_COMPLICADO)),
  'matriz-escritura-a-solo-lectura': async ({ yo, mundo }) => {
    const { uuid, permisos } = await rolLlamado(mundo, SOLO_LECTURA)
    return {
      hacer: async () => [
        await yo.put(MATRIZ, { roles: [{ uuid, permisos: [...permisos, ESCRITURA] }] }),
      ],
      quedoHecho: async () => (await permisosDe(mundo, uuid)).includes(ESCRITURA),
    }
  },
  'matriz-ultimo-admin': async ({ yo, mundo }) => {
    const { uuid, permisos } = await rolLlamado(mundo, ADMINISTRADOR)
    const sinEse = permisos.filter((clave) => clave !== ADMINISTRAR_TODO)
    return {
      hacer: async () => [await yo.put(MATRIZ, { roles: [{ uuid, permisos: sinEse }] })],
      quedoHecho: async () => !(await permisosDe(mundo, uuid)).includes(ADMINISTRAR_TODO),
    }
  },
  'roles-crear': crearRol(async (mundo) => [(await rolLlamado(mundo, 'Vendedor')).uuid]),
  'roles-editar': renombrar(false),
  'roles-renombrar-fijo': renombrar(true),
  'roles-borrar': borrar(false),
  'roles-borrar-fijo': borrar(true),
  'franjas-ver': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/identidad/franjas')],
      trajo: ([respuesta]) => respuesta?.texto.includes(ADMINISTRADOR) === true,
    }),
  'franja-poner': ponerFranja,
}
