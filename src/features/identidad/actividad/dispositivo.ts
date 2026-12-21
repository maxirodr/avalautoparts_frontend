const SISTEMAS = [
  [/Android/i, 'un celular Android'],
  [/iPhone|iPad/i, 'un iPhone o iPad'],
  [/Windows/i, 'una computadora con Windows'],
  [/Macintosh/i, 'una Mac'],
  [/Linux/i, 'una computadora con Linux'],
] as const

/** Desde qué equipo, en palabras: el texto crudo del navegador no le dice nada a nadie. */
export function nombreDelDispositivo(userAgent: string | null): string | null {
  if (userAgent === null) return null
  return SISTEMAS.find(([patron]) => patron.test(userAgent))?.[1] ?? 'otro equipo'
}
