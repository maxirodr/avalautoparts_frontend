import { send } from './transport'

function fileNameFrom(response: Response, fallback: string): string {
  const disposition = response.headers.get('Content-Disposition') ?? ''
  return /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallback
}

/** Baja un archivo de la API (con la sesión y los errores tipados) y lo guarda en el equipo. */
export async function downloadFile(path: string, fallbackName: string): Promise<void> {
  const response = await send(path, {})
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = fileNameFrom(response, fallbackName)
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
