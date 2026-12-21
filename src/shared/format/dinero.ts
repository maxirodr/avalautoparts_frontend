const PESOS_ENTEROS = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const IMPORTE = /^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/

/** «$ 320.000» o «$ 320.000,50»: los importes viajan en centavos, siempre enteros. */
export function pesos(centavos: number): string {
  const resto = Math.abs(centavos % 100)
  const entero = PESOS_ENTEROS.format(Math.trunc(Math.abs(centavos) / 100))
  const signo = centavos < 0 ? '-' : ''
  return `${signo}$ ${entero}${resto === 0 ? '' : `,${String(resto).padStart(2, '0')}`}`
}

/** Lo que se escribe en un campo de importe («320.000,50»), en centavos. `null` si no es un importe. */
export function centavosDe(texto: string): number | null {
  const limpio = texto.replace(/[$\s]/g, '')
  if (!IMPORTE.test(limpio)) return null
  const [entero = '0', decimales = ''] = limpio.replaceAll('.', '').split(',')
  return Number(entero) * 100 + Number(decimales.padEnd(2, '0'))
}

/** El importe guardado, como se escribe en el campo. */
export const importeEditable = (centavos: number | null | undefined): string =>
  centavos === null || centavos === undefined ? '' : pesos(centavos).replace('$ ', '')
