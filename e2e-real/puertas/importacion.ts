import { z } from 'zod'
import { datos, salioBien, type Respuesta } from '../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { como, estaEn, sectores } from './predio/datos.ts'
import {
  casosCargados,
  CORRIDAS,
  corridaSchema,
  filasEn,
  laCorrida,
  numeracionSchema,
  pendientes,
  posicionesSubidas,
  predioElegible,
  RP,
  subir,
  tiposSchema,
  VENTAS,
  ventaSchema,
  ventasSinDescontar,
} from './importacion/datos.ts'
import { CELDA_PELIGROSA, planillaDePosiciones, rpNuevo } from './importacion/planillas.ts'

const numeracion = (mundo: Parameters<typeof laCorrida>[0]) =>
  como(mundo, 'sistema', (c) => c.get(RP), numeracionSchema)

const bien = (respuestas: Respuesta[]) => respuestas.length > 0 && respuestas.every(salioBien)

/** Qué hace cada acción de docs/qa/puertas/esperado/importacion.json y cómo se comprueba. */
export const escenarios: Escenarios = {
  'tipos-ver': async ({ yo, mundo }) => {
    const predio = await predioElegible(mundo)
    return {
      hacer: async () => [await yo.get('/importacion/tipos')],
      trajo: (respuestas) =>
        bien(respuestas) &&
        respuestas.some((respuesta) =>
          datos(respuesta, tiposSchema).some(
            ({ tipo, lugar, lugares }) =>
              tipo === 'posiciones_sector' &&
              lugar === 'predio' &&
              lugares.some(({ uuid }) => uuid === predio),
          ),
        ),
    }
  },

  'corridas-ver': async ({ yo, mundo, unico }) => {
    const { corrida } = await posicionesSubidas(mundo, unico)
    return {
      hacer: async () => [
        await yo.get(`${CORRIDAS}?per_page=100`),
        await yo.get(`${CORRIDAS}/${corrida.uuid}`),
        await yo.get(`${CORRIDAS}/${corrida.uuid}/filas`),
      ],
      trajo: (respuestas) => {
        const [lista, una, filas] = respuestas
        if (!bien(respuestas) || lista === undefined || una === undefined || filas === undefined) {
          return false
        }
        const estados = datos(filas, z.array(z.object({ estado: z.string() }))).map((f) => f.estado)
        return (
          datos(lista, z.array(corridaSchema)).some(({ uuid }) => uuid === corrida.uuid) &&
          datos(una, corridaSchema).filas.rechazadas === 1 &&
          estados.includes('valida') &&
          estados.includes('error')
        )
      },
    }
  },

  'corrida-subir': async ({ yo, mundo, unico }) => {
    await sectores(mundo)
    const ubicacion = await predioElegible(mundo)
    const archivo = planillaDePosiciones(`subir-${unico}`, [
      { rp: rpNuevo(), zona: 'PU', sector: 1 },
    ])
    return {
      hacer: async () => [await subir(yo, 'posiciones_sector', archivo, { ubicacion })],
      // Queda la vista previa fila por fila y no se cargó nada.
      quedoHecho: async () => {
        const lista = await como(
          mundo,
          'sistema',
          (c) => c.get(`${CORRIDAS}?per_page=100`),
          z.array(corridaSchema),
        )
        const suya = lista.find((corrida) => corrida.archivo === archivo.nombre)
        return (
          suya?.estado === 'validada' &&
          suya.filas.validas === 1 &&
          (await filasEn(mundo, suya.uuid, 'aplicada')) === 0
        )
      },
    }
  },

  'corrida-confirmar': async ({ yo, mundo, unico }) => {
    const [rp = 0] = await casosCargados(mundo, unico, 1)
    const { corrida } = await posicionesSubidas(mundo, unico, rp)
    const { libre } = await sectores(mundo)
    // El RP es largo y nuevo: la búsqueda del predio trae solo ese vehículo.
    const [vehiculo] = await como(
      mundo,
      'predio',
      (c) => c.get(`/predio/vehiculos?buscar=${rp}`),
      z.array(z.object({ uuid: z.string() })),
    )
    if (vehiculo === undefined) throw new Error(`El RP ${rp} migrado no aparece en el predio.`)
    return {
      hacer: async () => [await yo.post(`${CORRIDAS}/${corrida.uuid}/aplicar`)],
      // La válida quedó en su sector; la rechazada no entró a medias y sigue en el informe.
      quedoHecho: async () =>
        (await laCorrida(mundo, corrida.uuid)).estado === 'aplicada' &&
        (await filasEn(mundo, corrida.uuid, 'aplicada')) === 1 &&
        (await filasEn(mundo, corrida.uuid, 'error')) === 1 &&
        (await estaEn(mundo, libre, { uuid: vehiculo.uuid, rp })),
    }
  },

  'corrida-rechazos': async ({ yo, mundo, unico }) => {
    const { corrida } = await posicionesSubidas(mundo, unico)
    return {
      hacer: async () => [await yo.get(`${CORRIDAS}/${corrida.uuid}/rechazos`)],
      // Cada rechazada con su motivo, y la celda que empieza con «=» escapada (seguridad A03).
      trajo: ([informe]) =>
        informe !== undefined &&
        salioBien(informe) &&
        informe.tipo.includes('text/csv') &&
        informe.texto.includes('se espera la letra de la zona') &&
        informe.texto.includes(`'${CELDA_PELIGROSA}`) &&
        !informe.texto.includes(`;${CELDA_PELIGROSA}`),
    }
  },

  'ventas-pendientes-ver': async ({ yo, mundo, unico }) => {
    const { masDeUna, ninguna } = await ventasSinDescontar(mundo, unico)
    // Las ventas salen de la más vieja a la más nueva: las de esta celda están en la última página.
    const ultima = Math.max(1, Math.ceil((await pendientes(mundo)).length / 100))
    return {
      hacer: async () => [await yo.get(`${VENTAS}?per_page=100&page=${ultima}`)],
      trajo: ([lista]) => {
        if (lista === undefined || !salioBien(lista)) return false
        const vistas = datos(lista, z.array(ventaSchema))
        const doble = vistas.find(({ uuid }) => uuid === masDeUna.uuid)
        const sola = vistas.find(({ uuid }) => uuid === ninguna.uuid)
        return (
          doble?.motivo === 'mas_de_una' &&
          doble.candidatas.length === 2 &&
          sola?.motivo === 'no_cruza'
        )
      },
    }
  },

  'venta-pendiente-resolver': async ({ yo, mundo, unico }) => {
    const { masDeUna } = await ventasSinDescontar(mundo, unico)
    const pieza = masDeUna.candidatas.find(({ disponible }) => disponible)?.uuid
    if (pieza === undefined)
      throw new Error('La venta no tiene ninguna pieza disponible para elegir.')
    return {
      hacer: async () => [await yo.post(`${VENTAS}/${masDeUna.uuid}/resolver`, { pieza })],
      quedoHecho: async () => !(await pendientes(mundo)).some(({ uuid }) => uuid === masDeUna.uuid),
    }
  },

  'rp-ver': async ({ yo, mundo, unico }) => {
    // El último caso migrado es el de RP más alto: los nuevos siempre crecen.
    const [rp] = await casosCargados(mundo, unico, 1)
    return {
      hacer: async () => [await yo.get(RP)],
      trajo: ([respuesta]) =>
        respuesta !== undefined &&
        salioBien(respuesta) &&
        datos(respuesta, numeracionSchema).mayor_cargado === rp,
    }
  },

  'rp-continuar': async ({ yo, mundo }) => {
    const { mayor_cargado, siguiente } = await numeracion(mundo)
    const numero = Math.max(mayor_cargado ?? 0, siguiente - 1) + 10
    return {
      hacer: async () => [await yo.put(RP, { siguiente: numero })],
      quedoHecho: async () => (await numeracion(mundo)).siguiente === numero,
    }
  },

  'rp-continuar-ya-usado': async ({ yo, mundo, unico }) => {
    const actual = await numeracion(mundo)
    const [migrado = 0] = actual.mayor_cargado === null ? await casosCargados(mundo, unico, 1) : []
    const mayor = actual.mayor_cargado ?? migrado
    return {
      hacer: async () => [await yo.put(RP, { siguiente: mayor })],
      // Si se hubiera aceptado, el próximo caso nuevo recibiría un RP que ya existe.
      quedoHecho: async () => (await numeracion(mundo)).siguiente === mayor,
    }
  },
}
