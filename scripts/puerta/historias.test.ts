import { describe, expect, it } from 'vitest'
import { juzgarHistorias, leerHistorias, type Historia } from './historias.ts'

const MARKDOWN = `# Historias
| H-SIS-01 | Entra | 1 |
## H-SIS-01 · Entra y abre en usuarios
- **Módulos que toca:** Identidad, Avisos (lee)
## H-VEN-01 · Busca una pieza — *(negativa)*
- **Módulos que toca:** Identidad (lee), Stock
## H-SUP-24 · Mira la actividad
- **Módulos que toca:** Identidad (lee)
`
const historia: Historia = { id: 'H-SIS-01', titulo: 'Entra', modulo: 'identidad' }
const reporte = (...estados: string[]) => ({
  suites: [
    {
      suites: [
        {
          specs: [
            { title: 'abre', tags: ['H-SIS-01'], tests: estados.map((status) => ({ status })) },
          ],
        },
      ],
    },
  ],
})
const estadoDe = (datos: unknown) => juzgarHistorias([historia], datos).map(({ estado }) => estado)

describe('las historias del módulo', () => {
  it('cierra cada historia el primer módulo que no solo lee', () => {
    expect(leerHistorias(MARKDOWN)).toEqual([
      { id: 'H-SIS-01', titulo: 'Entra y abre en usuarios', modulo: 'identidad' },
      { id: 'H-VEN-01', titulo: 'Busca una pieza — *(negativa)*', modulo: 'stock' },
      { id: 'H-SUP-24', titulo: 'Mira la actividad', modulo: 'identidad' },
    ])
  })
  it('está bien solo si pasaron todas sus pruebas', () => {
    expect(estadoDe(reporte('expected'))).toEqual(['bien'])
    expect(estadoDe(reporte('expected', 'unexpected'))).toEqual(['falla'])
  })
  it('sin prueba, o salteada, queda sin probar', () => {
    expect(estadoDe({ suites: [] })).toEqual(['sin probar'])
    expect(estadoDe(reporte('skipped'))).toEqual(['sin probar'])
    expect(estadoDe(reporte())).toEqual(['sin probar'])
  })
  it('una prueba de otra historia no la cubre', () => {
    const otra = { specs: [{ title: 'x', tags: ['H-SIS-010'], tests: [{ status: 'expected' }] }] }
    expect(estadoDe(otra)).toEqual(['sin probar'])
  })
})
