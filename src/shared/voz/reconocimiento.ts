/** Lo que se usa del reconocimiento de voz del navegador; TypeScript todavía no lo trae. */
export interface Reconocimiento {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { resultIndex: number; results: SpeechRecognitionResultList }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type Constructor = new () => Reconocimiento

declare global {
  interface Window {
    SpeechRecognition?: Constructor
    webkitSpeechRecognition?: Constructor
  }
}

/** `undefined` si este navegador no sabe escuchar: queda escribir o sacar una foto. */
export const reconocimientoDelNavegador = (): Constructor | undefined =>
  window.SpeechRecognition ?? window.webkitSpeechRecognition
