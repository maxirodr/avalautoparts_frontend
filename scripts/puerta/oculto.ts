import { randomUUID } from 'node:crypto'
import type { Respuesta } from './cliente.ts'
import type { Oculto } from './escenario.ts'
import type { Comparacion } from './veredicto.ts'

/** El id viaja en la respuesta de los dos lados: se lo saca para comparar el resto, letra por letra. */
const sinElId = (texto: string, id: string): string => texto.replaceAll(id, '<id>')

/** En qué difieren las dos tandas de respuestas, o null si son idénticas. */
export function diferenciaEntre(
  ajeno: Respuesta[],
  idAjeno: string,
  inexistente: Respuesta[],
  idInexistente: string,
): string | null {
  if (ajeno.length !== inexistente.length) {
    return `hizo ${ajeno.length} pedidos con el id ajeno y ${inexistente.length} con el que no existe`
  }
  for (const [indice, una] of ajeno.entries()) {
    const otra = inexistente[indice]
    if (otra === undefined) continue
    const texto = sinElId(una.texto, idAjeno)
    const textoDelOtro = sinElId(otra.texto, idInexistente)
    if (una.codigo !== otra.codigo || texto !== textoDelOtro) {
      return `al ajeno ${una.codigo} ${texto.slice(0, 160)}; al que no existe ${otra.codigo} ${textoDelOtro.slice(0, 160)}`
    }
  }
  return null
}

/** Pide lo mismo con un id que no existe, en la misma celda, y mira que lo ajeno siga igual. */
export async function compararConInexistente(
  oculto: Oculto,
  respuestas: Respuesta[],
  fotoAntes: string,
): Promise<Comparacion> {
  const idInexistente = randomUUID()
  const inexistente = await oculto.con(idInexistente)
  return {
    diferencia: diferenciaEntre(respuestas, oculto.id, inexistente, idInexistente),
    quedoIgual: oculto.foto() === fotoAntes,
  }
}
