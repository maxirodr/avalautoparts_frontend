import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { AREA_DEL_ADMINISTRADOR } from '../../../scripts/puerta/personas.ts'
import { ADMINISTRADOR_DE_AREA } from '../../../scripts/puerta/usuarios.ts'
import { verActividad } from './actividad.ts'
import { ajustar, ajustarse, sacarAjuste } from './ajustes.ts'
import {
  areaLlamada,
  areas as leerAreas,
  areasSchema,
  CASO_COMPLICADO,
  matriz,
  personasSchema,
  preparar,
  rolDescartable,
} from './datos.ts'
import {
  alguien,
  darDeAlta,
  editarPersona,
  listarPersonas,
  sumarRol,
  verOpciones,
  verPersona,
} from './personas.ts'
import { tildarSuRol } from './panelDelArea.ts'
import { borrar, crearRol, ponerFranja, renombrar, tildar, verMatriz } from './roles.ts'

export const PROPIA = AREA_DEL_ADMINISTRADOR
export const AJENA = 'Ventas'

/** Un permiso común (no protegido) de esa área, tomado de los que hay hoy. */
export async function permisoDelArea(mundo: Mundo, area: string): Promise<string> {
  const suyo = (await matriz(mundo)).permisos.find(
    (permiso) => permiso.area === area && !permiso.protegido && permiso.tipo === 'lectura',
  )
  const cualquiera = (await matriz(mundo)).permisos.find(
    (permiso) => permiso.area === area && !permiso.protegido,
  )
  const elegido = suyo ?? cualquiera
  if (elegido === undefined) throw new Error(`Ningún permiso común es del área ${area}.`)
  return elegido.clave
}

const delArea = (area: string) => async (mundo: Mundo) => [await permisoDelArea(mundo, area)]

/** Arma el escenario con un permiso de esa área: recién se sabe cuál al correr. */
const conPermisoDe =
  (area: string, armar: (clave: string) => Escenario): Escenario =>
  async (contexto) =>
    armar(await permisoDelArea(contexto.mundo, area))(contexto)

const nombrarAdministrador =
  (area: string): Escenario =>
  async (contexto) => {
    const { yo, mundo } = contexto
    const { uuid: persona } = await alguien(contexto, area)
    const uuid = await areaLlamada(mundo, area)
    const administradores = async () =>
      ((await leerAreas(mundo)).find((una) => una.uuid === uuid)?.administradores ?? []).map(
        (una) => una.uuid,
      )
    const antes = await administradores()
    const ruta = `/identidad/areas/${uuid}/administradores`
    return {
      hacer: async () => [await yo.put(ruta, { personas: [...antes, persona] })],
      quedoHecho: async () => (await administradores()).includes(persona),
      limpiar: () => preparar(mundo, (s) => s.put(ruta, { personas: antes })),
    }
  }

/** La lista de quien administra un área trae a los suyos y a nadie más. */
const listarLosDelArea: Escenario = async (contexto) => {
  const prueba = await listarPersonas(PROPIA)(contexto)
  if (contexto.usuario !== ADMINISTRADOR_DE_AREA || !('trajo' in prueba)) return prueba
  return {
    ...prueba,
    trajo: async (respuestas) => {
      const deOtraArea = await contexto.yo.get('/identidad/usuarios?per_page=100&buscar=vendedor')
      const colados = datos(deOtraArea, personasSchema)
      return (await prueba.trajo(respuestas)) && colados.length === 0
    },
  }
}

export const areas: Escenarios = {
  'areas-ver': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/identidad/areas')],
      trajo: ([respuesta]) =>
        respuesta !== undefined &&
        datos(respuesta, areasSchema).some(({ nombre }) => nombre === PROPIA),
    }),
  'areas-administradores': nombrarAdministrador(AJENA),
  'area-usuarios-listar': listarLosDelArea,
  'area-usuarios-opciones': verOpciones,
  'area-usuarios-ver-propia': verPersona(PROPIA),
  'area-usuarios-ver-ajena': verPersona(AJENA),
  'area-usuarios-alta-propia': darDeAlta(PROPIA),
  'area-usuarios-alta-ajena': darDeAlta(AJENA),
  'area-usuarios-editar-propia': editarPersona(PROPIA),
  'area-usuarios-editar-ajena': editarPersona(AJENA),
  'area-roles-propia': conPermisoDe(PROPIA, (clave) => sumarRol([clave], PROPIA)),
  'area-roles-de-otra-area': conPermisoDe(AJENA, (clave) => sumarRol([clave], PROPIA)),
  'area-ajuste-propia': conPermisoDe(PROPIA, (clave) => ajustar([clave], PROPIA)),
  'area-ajuste-sacar-propia': conPermisoDe(PROPIA, (clave) => sacarAjuste([clave], PROPIA)),
  'area-ajuste-ajena': conPermisoDe(PROPIA, (clave) => ajustar([clave], AJENA)),
  'area-ajuste-permiso-de-otra-area': conPermisoDe(AJENA, (clave) => ajustar([clave], PROPIA)),
  'area-ajuste-a-si-mismo': conPermisoDe(PROPIA, ajustarse),
  'area-ajuste-protegido': ajustar(CASO_COMPLICADO, PROPIA),
  'area-matriz-ver': verMatriz,
  'area-matriz-propia': tildar(delArea(PROPIA), { area: PROPIA }),
  'area-matriz-ajena': tildar(delArea(AJENA), { area: PROPIA }),
  'area-roles-crear': crearRol(async (mundo, unico) => {
    const permisos = [await permisoDelArea(mundo, PROPIA)]
    return [await rolDescartable(mundo, { nombre: `Base ${unico}`, permisos, area: PROPIA })]
  }, PROPIA),
  'area-rol-editar-propia': renombrar(false, PROPIA),
  'area-rol-editar-ajena': renombrar(false, AJENA),
  'area-rol-borrar': borrar(false, PROPIA),
  'area-matriz-rol-ajeno': tildar(delArea(PROPIA), { area: AJENA }),
  'area-matriz-rol-fijo': tildar(delArea(PROPIA), { area: PROPIA, fijo: true }),
  'area-matriz-rol-propio': tildarSuRol((mundo) => permisoDelArea(mundo, PROPIA), PROPIA),
  'area-areas-administradores': nombrarAdministrador(PROPIA),
  'area-franja': ponerFranja,
  'area-actividad': verActividad,
}
