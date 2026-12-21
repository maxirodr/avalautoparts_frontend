/**
 * A qué pantalla lleva cada aviso, según de qué trata (`sujeto.tipo` del servidor). Cada módulo
 * suma acá su destino cuando su pantalla existe: sin destino no hay enlace, nunca uno roto.
 */
const DESTINOS: Record<string, (uuid: string) => string> = {}

export function rutaDelOrigen(
  sujeto: { tipo: string; uuid: string | null } | null,
  destinos = DESTINOS,
): string | null {
  if (sujeto === null || sujeto.uuid === null) return null
  return destinos[sujeto.tipo]?.(encodeURIComponent(sujeto.uuid)) ?? null
}
