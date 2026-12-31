import { RUTA_CASOS, RUTA_LOGISTICA } from '@/features/casos/rutasDeCasos'
import {
  RUTA_CATALOGO,
  RUTA_OBLEAS,
  RUTA_OBLEAS_PARA_PEGAR,
  RUTA_TRAMITES,
  RUTA_URGENTE,
} from '@/features/tramites/rutasDeTramites'
import {
  RUTA_ACTIVIDAD,
  RUTA_AUTORIZACIONES,
  RUTA_INICIO,
  RUTA_PERMISOS,
  RUTA_USUARIOS,
} from '../session/navegacionDeSesion'
import { RUTA_OCUPACION, RUTA_RECEPCION } from '@/features/predio/rutasDePredio'
import { RUTA_STOCK, RUTA_SUGERIDAS } from '@/features/stock/rutasDeStock'
import { RUTA_CONSULTAS, RUTA_ORDENES, RUTA_TRABAJO } from '@/features/ordenes/rutasDeOrdenes'
import type { Inicio } from './inicioApi'

/**
 * La pantalla de cada clave que manda el servidor. Cada módulo suma la suya cuando la pantalla
 * existe: lo que no está acá no se dibuja como acceso.
 */
const DESTINOS: ReadonlyMap<string, string> = new Map([
  ['casos', RUTA_CASOS],
  ['logistica', RUTA_LOGISTICA],
  ['recepcion', RUTA_RECEPCION],
  ['ocupacion', RUTA_OCUPACION],
  ['consulta_stock', RUTA_STOCK],
  ['piezas_sugeridas', RUTA_SUGERIDAS],
  ['trabajo_del_dia', RUTA_TRABAJO],
  ['consultas_buscador', RUTA_CONSULTAS],
  ['ordenes_desarme', RUTA_ORDENES],
  ['usuarios', RUTA_USUARIOS],
  ['permisos', RUTA_PERMISOS],
  ['actividad', RUTA_ACTIVIDAD],
  ['autorizaciones_pendientes', RUTA_AUTORIZACIONES],
  ['tramites', RUTA_TRAMITES],
  ['obleas', RUTA_OBLEAS],
  ['obleas_para_pegar', RUTA_OBLEAS_PARA_PEGAR],
  ['catalogo_de_piezas', RUTA_CATALOGO],
  ['pedir_urgente', RUTA_URGENTE],
])

export const destinoDe = (clave: string): string | null => DESTINOS.get(clave) ?? null

/** Dónde se abre el sistema al entrar: la pantalla de su trabajo o, si no hay, el inicio. */
export function rutaDeApertura(inicio: Inicio | undefined): string {
  const abre = inicio?.abre ?? null
  return (abre === null ? null : destinoDe(abre.clave)) ?? RUTA_INICIO
}
