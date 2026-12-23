import { z } from 'zod'

/** Lo que devuelve un `<input type="file">` obligatorio, ya convertido en el archivo. */
export const archivoObligatorioSchema = z.unknown().transform((elegido, contexto): File => {
  const archivo = elegido instanceof FileList ? elegido.item(0) : null
  if (archivo !== null) return archivo
  contexto.addIssue({ code: 'custom', message: 'Elegí el archivo.' })
  return z.NEVER
})

export const archivoOpcionalSchema = z
  .unknown()
  .transform((elegido): File | null => (elegido instanceof FileList ? elegido.item(0) : null))
