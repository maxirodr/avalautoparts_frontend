import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import { alguien } from './personas.ts'

const RAIZ = '/identidad/actividad'
const ALTA = 'identidad.persona_creada'
const renglones = z.array(z.object({ accion: z.string(), entidad_uuid: z.string().nullable() }))

/** Aparece algo que se acaba de hacer. */
export const verActividad: Escenario = async (contexto) => {
  const { uuid } = await alguien(contexto)
  return {
    hacer: async () => [await contexto.yo.get(`${RAIZ}?accion=${ALTA}&per_page=100`)],
    trajo: ([respuesta]) =>
      respuesta !== undefined &&
      datos(respuesta, renglones).some((renglon) => renglon.entidad_uuid === uuid),
  }
}

export const actividad: Escenarios = {
  'actividad-ver': verActividad,
  'actividad-acciones': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get(`${RAIZ}/acciones`)],
      trajo: ([respuesta]) => respuesta?.texto.includes(ALTA) === true,
    }),
  'actividad-personas': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get(`${RAIZ}/personas`)],
      trajo: ([respuesta]) => respuesta?.texto.includes('Vendedor de Prueba') === true,
    }),
  'actividad-exportar': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get(`${RAIZ}/exportar?accion=${ALTA}`)],
      // Una planilla de Excel de verdad empieza así (es un zip).
      trajo: ([respuesta]) =>
        respuesta?.tipo.includes('spreadsheetml') === true && respuesta.texto.startsWith('PK'),
    }),
}
