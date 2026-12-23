import type { Paso, Tramite } from '../api/tramitesApi'

interface PasoPosible {
  que: Paso
  texto: string
  principal: boolean
}

const SIN_ENVIAR = new Set<Tramite['estado']>(['armando', 'lista_congelada'])

/** Los botones de cada estado. Si a un paso le falta algo, lo dice el servidor al tocarlo. */
export function pasosPosibles({ estado, documentacion_en_bahia_at }: Tramite): PasoPosible[] {
  if (estado === 'rechazado') {
    return [{ que: 'rehacer', texto: 'Volver a armar el trámite', principal: true }]
  }
  if (!SIN_ENVIAR.has(estado)) return []
  const faltaDocumentacion = documentacion_en_bahia_at === null
  const pasos: PasoPosible[] = []
  if (faltaDocumentacion) {
    pasos.push({
      que: 'documentacion-en-bahia',
      texto: 'Ya está la documentación en Bahía Blanca',
      principal: true,
    })
  }
  if (estado === 'armando') {
    pasos.push({ que: 'congelar-lista', texto: 'Presentar la lista de piezas', principal: false })
  }
  pasos.push({ que: 'enviar', texto: 'Registrar el envío al ente', principal: !faltaDocumentacion })
  return pasos
}
