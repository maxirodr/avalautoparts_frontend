const ZONA = 'America/Argentina/Buenos_Aires'
const DIA_MS = 86_400_000

const dia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA })
const hora = new Intl.DateTimeFormat('es-AR', {
  timeZone: ZONA,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const fecha = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, dateStyle: 'short' })

/** El día de hoy en Argentina, `AAAA-MM-DD`. */
export const hoy = (): string => dia.format(new Date())

/** «hoy 08:44», «ayer 18:30» o «6/10/26 08:44», siempre en hora de Argentina. */
export function cuando(iso: string, ahora: Date = new Date()): string {
  const momento = new Date(iso)
  const diaDelMomento = dia.format(momento)
  if (diaDelMomento === dia.format(ahora)) return `hoy ${hora.format(momento)}`
  if (diaDelMomento === dia.format(new Date(ahora.getTime() - DIA_MS))) {
    return `ayer ${hora.format(momento)}`
  }
  return `${fecha.format(momento)} ${hora.format(momento)}`
}
