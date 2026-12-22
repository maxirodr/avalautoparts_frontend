import { z } from 'zod'
import { datos, salioBien } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import { crearPersona, opcionesDePersonas } from '../../../scripts/puerta/personas.ts'
import {
  ADMINISTRADOR,
  buscarPersona,
  correoDe,
  ficha,
  personasSchema,
  preparar,
  rolDescartable,
  rolLlamado,
  uuidDe,
} from './datos.ts'

const RAIZ = '/identidad/usuarios'
const resumen = z.object({ con_acceso: z.number(), sin_acceso: z.number() })
const opciones = z.object({ roles: z.array(z.object({ nombre: z.string() })) })
const uuidSolo = z.object({ uuid: z.string() })

/** Alguien ajeno al usuario en prueba, para mirarlo o cambiarlo sin tocar a los 12. */
/** La fila de la persona en la base, para ver que quedó igual. */
export const filaDe = ({ mundo }: Contexto, uuid: string): string =>
  mundo.enLaBase('select * from users where uuid = ?', [uuid])

export const alguien = ({ mundo, unico }: Contexto, area?: string) =>
  crearPersona(mundo, {
    usuario: `p${unico}`,
    roles: ['Vendedor'],
    ...(area === undefined ? {} : { area }),
  })

/** Ver la lista: aparece alguien de esa área y no aparece el que se le esconde. */
export const listarPersonas =
  (area?: string): Escenario =>
  async (contexto) => {
    const { yo } = contexto
    const { usuario } = await alguien(contexto, area)
    return {
      hacer: async () => [await yo.get(`${RAIZ}?per_page=100&buscar=${usuario}`)],
      trajo: ([respuesta]) =>
        respuesta !== undefined &&
        datos(respuesta, personasSchema).some((persona) => persona.usuario === usuario),
    }
  }

export const verOpciones: Escenario = ({ yo }) =>
  Promise.resolve({
    hacer: async () => [await yo.get(`${RAIZ}/opciones`)],
    trajo: ([respuesta]) => respuesta !== undefined && datos(respuesta, opciones).roles.length > 0,
  })

export const verPersona =
  (area?: string): Escenario =>
  async (contexto) => {
    const { uuid } = await alguien(contexto, area)
    const pedir = async (id: string) => [await contexto.yo.get(`${RAIZ}/${id}`)]
    return {
      hacer: () => pedir(uuid),
      trajo: ([respuesta]) => respuesta !== undefined && datos(respuesta, uuidSolo).uuid === uuid,
      oculto: { id: uuid, con: pedir, foto: () => filaDe(contexto, uuid) },
    }
  }

export const darDeAlta =
  (area?: string, rol?: string): Escenario =>
  async ({ yo, mundo, unico }) => {
    const usuario = `alta${unico}`
    const lista = await opcionesDePersonas(mundo)
    const uuidDelArea = lista.areas.find(({ nombre }) => nombre === area)?.uuid ?? null
    const roles = rol === undefined ? [] : [(await rolLlamado(mundo, rol)).uuid]
    const cuerpo = {
      nombre: `Alta ${unico}`,
      usuario,
      email: correoDe(usuario),
      area: uuidDelArea,
      roles,
      sucursales: [],
    }
    return {
      hacer: async () => [await yo.post(RAIZ, cuerpo)],
      quedoHecho: async () => (await buscarPersona(mundo, usuario)) !== null,
    }
  }

export const editarPersona =
  (area?: string): Escenario =>
  async (contexto) => {
    const { yo, mundo, unico } = contexto
    const { uuid } = await alguien(contexto, area)
    const nombre = `Editada ${unico}`
    const editar = async (id: string) => [
      await yo.patch(`${RAIZ}/${id}`, { nombre, activo: false }),
    ]
    return {
      hacer: () => editar(uuid),
      oculto: { id: uuid, con: editar, foto: () => filaDe(contexto, uuid) },
      quedoHecho: async () => {
        const quedo = await ficha(mundo, uuid)
        return quedo.nombre === nombre || !quedo.activo
      },
    }
  }

/** Le suma a alguien un rol recién creado con esos permisos. */
export const sumarRol =
  (permisos: string[], area?: string): Escenario =>
  async (contexto) => {
    const { yo, mundo, unico } = contexto
    const { uuid } = await crearPersona(mundo, {
      usuario: `p${unico}`,
      roles: [],
      ...(area === undefined ? {} : { area }),
    })
    const rol = await rolDescartable(mundo, { nombre: `Rol ${unico}`, permisos })
    return {
      hacer: async () => [await yo.put(`${RAIZ}/${uuid}/roles`, { roles: [rol] })],
      quedoHecho: async () => (await ficha(mundo, uuid)).roles.some((uno) => uno.uuid === rol),
    }
  }

export const personas: Escenarios = {
  'usuarios-listar': listarPersonas(),
  'usuarios-resumen': async ({ yo, mundo }) => {
    const sistema = await mundo.como('sistema')
    const real = datos(await sistema.get(`${RAIZ}/resumen`), resumen)
    return {
      hacer: async () => [await yo.get(`${RAIZ}/resumen`)],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, resumen).con_acceso === real.con_acceso,
    }
  },
  'usuarios-opciones': verOpciones,
  'usuarios-ver': verPersona(),
  'usuarios-alta': darDeAlta(undefined, 'Vendedor'),
  'usuarios-editar': editarPersona(),
  'usuarios-roles': sumarRol(['casos.ver']),
  'usuarios-roles-propios': async ({ yo, mundo, usuario, unico }) => {
    const uuid = await uuidDe(mundo, usuario)
    const suyos = (await ficha(mundo, uuid)).roles.map((rol) => rol.uuid)
    const nuevo = await rolDescartable(mundo, { nombre: `Rol propio ${unico}` })
    const poner = (roles: string[]) =>
      preparar(mundo, (s) => s.put(`${RAIZ}/${uuid}/roles`, { roles }))
    return {
      hacer: async () => [await yo.put(`${RAIZ}/${uuid}/roles`, { roles: [...suyos, nuevo] })],
      quedoHecho: async () => (await ficha(mundo, uuid)).roles.some((rol) => rol.uuid === nuevo),
      limpiar: () => poner(suyos),
    }
  },
  'usuarios-baja-ultimo-admin': async ({ yo, mundo }) => {
    const uuid = await uuidDe(mundo, 'sistema')
    return {
      hacer: async () => [await yo.patch(`${RAIZ}/${uuid}`, { activo: false })],
      // Si quedara sin acceso, ya no podría entrar.
      quedoHecho: async () => !salioBien(await mundo.entrar(mundo.anonimo(), 'sistema')),
    }
  },
  'usuarios-roles-ultimo-admin': async ({ yo, mundo }) => {
    const uuid = await uuidDe(mundo, 'sistema')
    const { uuid: vendedor } = await rolLlamado(mundo, 'Vendedor')
    return {
      hacer: async () => [await yo.put(`${RAIZ}/${uuid}/roles`, { roles: [vendedor] })],
      quedoHecho: async () =>
        !(await ficha(mundo, uuid)).roles.some(({ nombre }) => nombre === ADMINISTRADOR),
    }
  },
}
