import type { FotoGuardada } from './base'

const LADO_MAXIMO = 1600
const CALIDAD = 0.75

/**
 * Achica la foto antes de guardarla (ADR-006 §3): sin señal se juntan varias y tienen que salir
 * rápido. Si el navegador no puede leer ese formato, va la original y la convierte el servidor.
 */
export async function achicarFoto(archivo: File): Promise<FotoGuardada> {
  const chica = await redibujar(archivo).catch(() => null)
  const elegida = chica !== null && chica.size < archivo.size ? chica : archivo
  return {
    bytes: await elegida.arrayBuffer(),
    mime: elegida.type,
    nombre: elegida === archivo ? archivo.name : 'foto.jpg',
  }
}

async function redibujar(archivo: File): Promise<Blob | null> {
  const imagen = await createImageBitmap(archivo)
  try {
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(imagen.width * escala)
    lienzo.height = Math.round(imagen.height * escala)
    lienzo.getContext('2d')?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    return await new Promise((listo) => {
      lienzo.toBlob(listo, 'image/jpeg', CALIDAD)
    })
  } finally {
    imagen.close()
  }
}
