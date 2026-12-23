import { ENTREGA_EN_CONSTRUCCION } from './historiasDeclaradas.ts'

/** En qué entrega cae una historia según el backlog: la primera de los ítems que la nombran. */
export interface EntregaDeLaHistoria {
  entrega: number
  items: string[]
}

const FILA = /^\|\s*(E(\d+)-[A-Z0-9]+-\d+)\s*\|\s*(H-[A-Z]+-\d+(?:\s*,\s*H-[A-Z]+-\d+)*)\s*\|/gm

/** La tabla «ítem → historias» del backlog: `| E2-CAS-01 | H-LOG-14, H-SUP-17 |`. */
export function entregasDelBacklog(markdown: string): ReadonlyMap<string, EntregaDeLaHistoria> {
  const entregas = new Map<string, EntregaDeLaHistoria>()
  for (const [, item = '', numero = '', historias = ''] of markdown.matchAll(FILA)) {
    for (const id of historias.split(/\s*,\s*/)) {
      const previa = entregas.get(id)
      entregas.set(id, {
        entrega: Math.min(previa?.entrega ?? Number(numero), Number(numero)),
        items: [...(previa?.items ?? []), item],
      })
    }
  }
  return entregas
}

/** Por qué una historia no entra a esta puerta, o null si entra. */
export function deOtraEntrega(entrega: EntregaDeLaHistoria | undefined): string | null {
  if (entrega === undefined || entrega.entrega === ENTREGA_EN_CONSTRUCCION) return null
  return `es de la Entrega ${entrega.entrega} (backlog ${entrega.items.join(', ')}): entra a la puerta cuando se construya`
}
