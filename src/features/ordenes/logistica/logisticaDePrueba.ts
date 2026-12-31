import type { UnidadEnLogistica, VehiculoEnLogistica } from '../api/logisticaApi'

const HACE_UN_RATO = new Date(Date.now() - 20 * 60_000).toISOString()

const entero: UnidadEnLogistica = {
  parte: null,
  estructura_uuid: null,
  donde_esta: 'La Loma · T-1',
  se_desarma_el_interior_ahi: false,
  pedidos_a_las_gruas: [],
  envio_a_desarme: null,
  compactacion: null,
  se_puede_mandar_a_desarmar: true,
}

/** Datos ficticios: un vehículo a medio desarmar, parado donde no se hace el desarme de interior. */
export const aMedioDesarmar: VehiculoEnLogistica = {
  caso_uuid: 'caso-1',
  rp: 4005,
  partido: false,
  desarme: { cargadas: 20, le_quedan: 8, ya_salieron: 12, porcentaje: 60 },
  ordenes_abiertas: 2,
  unidades: [entero],
}

/** El mismo, ya mandado al desarme de interior: tiene su pedido a las grúas con responsable. */
export const mandadoADesarmar: VehiculoEnLogistica = {
  ...aMedioDesarmar,
  unidades: [
    {
      ...entero,
      pedidos_a_las_gruas: [
        {
          uuid: 'pedido-1',
          estado: 'tomado',
          estado_etiqueta: 'Tomado',
          area: 'interior',
          area_etiqueta: 'Desarme de interior',
          responsable: { uuid: 'persona-grua', nombre: 'Gruista Prueba' },
          pedido_at: HACE_UN_RATO,
          tomado_at: HACE_UN_RATO,
        },
      ],
      envio_a_desarme: {
        uuid: 'envio-1',
        estado: 'pendiente',
        estado_etiqueta: 'Esperando que lo lleven',
        mandado_por: { uuid: 'persona-jefe', nombre: 'Jefa Prueba' },
        mandado_at: HACE_UN_RATO,
        nota: null,
      },
      se_puede_mandar_a_desarmar: false,
    },
  ],
}

/** Otro, partido: el chasis ya está marcado para compactar y la cabina sigue en su lugar. */
export const partidoEnLogistica: VehiculoEnLogistica = {
  caso_uuid: 'caso-2',
  rp: 4006,
  partido: true,
  desarme: null,
  ordenes_abiertas: 0,
  unidades: [
    {
      ...entero,
      parte: 'chasis',
      estructura_uuid: 'estructura-chasis',
      donde_esta: 'La Loma · T-2',
      compactacion: 'marcada',
      se_puede_mandar_a_desarmar: false,
    },
    {
      ...entero,
      parte: 'cabina',
      estructura_uuid: 'estructura-cabina',
      donde_esta: 'Centro · Al fondo',
    },
  ],
}
