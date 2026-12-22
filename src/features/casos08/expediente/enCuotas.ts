const CENTESIMAS = 100

/** De centésimas a cuotas, como se dice: 750 → «7,5 cuotas». */
export function enCuotas(centesimas: number): string {
  const cuotas = centesimas / CENTESIMAS
  return `${cuotas.toLocaleString('es-AR')} ${cuotas === 1 ? 'cuota' : 'cuotas'}`
}

/** Lo escrito en cuotas («7» o «0,25»), en centésimas; `null` si no se entiende. */
export function centesimasDe(texto: string): number | null {
  return /^\d{1,2}([.,]\d{1,2})?$/.test(texto)
    ? Math.round(Number(texto.replace(',', '.')) * CENTESIMAS)
    : null
}
