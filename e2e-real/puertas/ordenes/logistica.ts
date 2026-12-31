import { z } from 'zod'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como } from '../predio/datos.ts'
import { orden, ordenNueva, ordenQueEsperaElAuto, vehiculoRecibido } from './datos.ts'

const deLogistica = (caso: string) => `/ordenes/logistica/vehiculos?casos[]=${caso}`
const filas = z.array(
  z.object({ unidades: z.array(z.object({ envio_a_desarme: z.unknown().nullable() })) }),
)

/** Si ya lo mandaron al desarme de interior, según lo que ve supervisión en logística. */
async function mandadoADesarmar(mundo: Mundo, caso: string): Promise<boolean> {
  const [fila] = await como(mundo, 'supervision', (c) => c.get(deLogistica(caso)), filas)
  return fila?.unidades.some((unidad) => unidad.envio_a_desarme !== null) === true
}

export const logistica: Escenarios = {
  'movimientos-ver': async ({ yo, mundo, unico }) => {
    const { movimiento } = await ordenQueEsperaElAuto(mundo, unico)
    return {
      hacer: async () => [await yo.get('/ordenes/movimientos?per_page=100')],
      trajo: ([respuesta]) => respuesta?.texto.includes(movimiento) === true,
    }
  },
  'movimiento-tomar': async ({ yo, mundo, unico }) => {
    const { movimiento, orden: pedida } = await ordenQueEsperaElAuto(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/ordenes/movimientos/${movimiento}/tomar`)],
      quedoHecho: async () => (await orden(mundo, pedida.uuid)).movimiento?.estado === 'tomado',
    }
  },
  // A medio desarmar: una pieza ya salió (la orden quedó lista) y la otra sigue puesta.
  'mas-desarmados': async ({ yo, mundo, unico }) => {
    const { orden: pedida, vehiculo } = await ordenNueva(mundo, unico)
    for (const paso of ['tomar', 'lista']) {
      await como(mundo, 'predio', (c) => c.post(`/ordenes/${pedida.uuid}/${paso}`), z.unknown())
    }
    return {
      hacer: async () => [await yo.get('/ordenes/mas-desarmados?per_page=100')],
      trajo: ([respuesta]) => respuesta?.texto.includes(vehiculo.caso.uuid) === true,
    }
  },
  'logistica-vehiculos': async ({ yo, mundo, unico }) => {
    const { vehiculo } = await ordenQueEsperaElAuto(mundo, unico)
    return {
      hacer: async () => [await yo.get(deLogistica(vehiculo.caso.uuid))],
      trajo: ([respuesta]) => respuesta?.texto.includes(vehiculo.caso.uuid) === true,
    }
  },
  'logistica-desarme-interior': async ({ yo, mundo, unico }) => {
    const { caso } = await vehiculoRecibido(mundo, unico)
    return {
      hacer: async () => [
        await yo.post(`/ordenes/logistica/vehiculos/${caso.uuid}/desarme-interior`, {
          nota: `Puerta ${unico}`,
        }),
      ],
      quedoHecho: () => mandadoADesarmar(mundo, caso.uuid),
    }
  },
}
