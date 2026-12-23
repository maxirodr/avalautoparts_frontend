/** El identificador que nace en el equipo (UUIDv7: ordenado por fecha), así reenviar no duplica. */
export function nuevoUuid(ahora: number = Date.now()): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const tiempo = ahora.toString(16).padStart(12, '0')
  const azar = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  const variante = ((bytes[8] ?? 0) & 0x3f) | 0x80
  return [
    tiempo.slice(0, 8),
    tiempo.slice(8),
    `7${azar.slice(13, 16)}`,
    `${variante.toString(16)}${azar.slice(18, 20)}`,
    azar.slice(20),
  ].join('-')
}
