/**
 * Lo que la lista «Módulos que toca» de una historia no alcanza para decidir. Lo decide quien
 * coordina; cada entrada sale en el informe con su porqué.
 */

/** La entrega que se está construyendo: las historias de otra, según el backlog, quedan aparte. */
export const ENTREGA_EN_CONSTRUCCION = 1

/** Quién la cierra: el dueño de la pantalla de destino. Adónde abre cada persona lo decide identidad. */
export const DUENO_DE_LA_HISTORIA: Readonly<Record<string, { modulo: string; porque: string }>> = {
  'H-BUS-10': { modulo: 'identidad', porque: 'adónde abre lo decide /identidad/inicio' },
  'H-LOG-01': { modulo: 'identidad', porque: 'adónde abre lo decide /identidad/inicio' },
  'H-VEN-01': { modulo: 'identidad', porque: 'adónde abre lo decide /identidad/inicio' },
  'H-SUP-06': {
    modulo: 'predio',
    porque: 'la pantalla de los vehículos por identificar es del predio',
  },
}

/** Todavía no se puede recorrer: queda sin probar con esta causa, no con «no hay una prueba». */
export const SIN_PRUEBA_POSIBLE: Readonly<Record<string, string>> = {
  'H-SUP-15': 'el módulo Órdenes todavía no existe: no hay una orden sin seña que avise',
}
