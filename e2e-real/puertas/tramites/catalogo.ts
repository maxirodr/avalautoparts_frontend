import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { catalogo, PIEZAS_SIMPLES, piezasPedidas, preparar } from './datos.ts'

/** La última pieza del catálogo que no se pide: ninguna otra celda la usa. */
async function piezaQueNoSePide(mundo: Mundo): Promise<string> {
  const pieza = (await catalogo(mundo)).findLast(({ pedida }) => !pedida)
  if (pieza === undefined) throw new Error('Todas las piezas del catálogo se piden.')
  return pieza.uuid
}

const sePide = async (mundo: Mundo, uuid: string) =>
  (await catalogo(mundo)).find((pieza) => pieza.uuid === uuid)?.pedida === true

export const escenariosDelCatalogo: Escenarios = {
  'catalogo-ver': async ({ yo, mundo }) => {
    const [pieza = ''] = await piezasPedidas(mundo, PIEZAS_SIMPLES)
    return {
      hacer: async () => [await yo.get('/tramites/catalogo')],
      trajo: ([respuesta]) => respuesta?.texto.includes(pieza) === true,
    }
  },
  'catalogo-marcar-pedidas': async ({ yo, mundo }) => {
    const pieza = await piezaQueNoSePide(mundo)
    return {
      hacer: async () => [
        await yo.put('/tramites/catalogo/pedidas', { piezas: [pieza], pedida: true }),
      ],
      quedoHecho: () => sePide(mundo, pieza),
      limpiar: () =>
        preparar(mundo, (a) =>
          a.put('/tramites/catalogo/pedidas', { piezas: [pieza], pedida: false }),
        ),
    }
  },
}
