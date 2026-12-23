import { urlDeArchivo } from './urlDeArchivo'

const EXTENSION = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])

async function traerFoto(ruta: string, nombre: string): Promise<File> {
  const respuesta = await fetch(urlDeArchivo(ruta), { credentials: 'include' })
  if (!respuesta.ok) throw new Error('No se pudo traer la foto. Reintentá.')
  const contenido = await respuesta.blob()
  return new File([contenido], `${nombre}.${EXTENSION.get(contenido.type) ?? 'jpg'}`, {
    type: contenido.type,
  })
}

/** Guarda la foto en el equipo, con un nombre que diga qué es. */
export async function descargarFoto(ruta: string, nombre: string): Promise<void> {
  const foto = await traerFoto(ruta, nombre)
  const url = URL.createObjectURL(foto)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = foto.name
  enlace.click()
  URL.revokeObjectURL(url)
}

/** El celular abre su propio menú de compartir; la computadora puede no tenerlo. */
export const sePuedeCompartir = (): boolean =>
  typeof navigator.canShare === 'function' &&
  navigator.canShare({ files: [new File([''], 'foto.jpg', { type: 'image/jpeg' })] })

export async function compartirFoto(ruta: string, nombre: string): Promise<void> {
  const foto = await traerFoto(ruta, nombre)
  try {
    await navigator.share({ files: [foto], title: nombre })
  } catch (error: unknown) {
    // La persona cerró el menú sin elegir: no es un error.
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
  }
}
