import { subirFoto } from '../api/fichaApi'

/** Sube las fotos de a una (señal despareja). El caso ya existe: lo que falle se cuenta, no lo frena. */
export async function subirFotosDelAlta(
  uuid: string,
  fotos: readonly File[],
): Promise<string | null> {
  const fallas: string[] = []
  for (const foto of fotos) {
    try {
      await subirFoto(uuid, foto)
    } catch (error: unknown) {
      fallas.push(`${foto.name}: ${error instanceof Error ? error.message : 'no se pudo subir.'}`)
    }
  }
  return fallas.length === 0 ? null : `Quedaron fotos sin subir. ${fallas.join(' ')}`
}
