const SOLO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/
const enArgentina = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** «05/08/2026». Una fecha sin hora se muestra tal cual: pasarla por zona horaria la correría un día. */
export function fecha(iso: string): string {
  const partes = SOLO_FECHA.exec(iso)
  if (partes === null) return enArgentina.format(new Date(iso))
  const [, anio = '', mes = '', dia = ''] = partes
  return `${dia}/${mes}/${anio}`
}

/** Lo que se elige en un campo de fecha y hora, dicho en la hora de Argentina. */
export const conHoraArgentina = (local: string): string => `${local}:00-03:00`
