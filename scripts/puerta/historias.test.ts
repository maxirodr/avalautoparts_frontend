import { describe, expect, it } from 'vitest'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { juzgarHistorias, leerHistorias, porQueNoCorrio, type Historia } from './historias.ts'

const MARKDOWN = `# Historias
| H-SIS-01 | Entra | 1 |
## H-SIS-01 · Entra y abre en usuarios
- **Módulos que toca:** Identidad, Avisos (lee)
## H-VEN-02 · Busca una pieza — *(negativa)*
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
      { id: 'H-VEN-02', titulo: 'Busca una pieza — *(negativa)*', modulo: 'stock' },
      { id: 'H-SUP-24', titulo: 'Mira la actividad', modulo: 'identidad' },
    ])
  })
  it('si quien coordina declaró el dueño, la cierra ese módulo y el informe dice por qué', () => {
    const [porIdentificar] = leerHistorias(
      '## H-SUP-06 · Ve los vehículos por identificar\n- **Módulos que toca:** Predio (lee), Avisos\n',
    )
    expect(porIdentificar?.modulo).toBe('predio')
    expect(porIdentificar?.porque).toContain('la cierra predio y no avisos')
  })
  it('la que todavía no se puede recorrer queda sin probar con su causa, aunque tenga pruebas', () => {
    const sinSena: Historia = { id: 'H-SUP-15', titulo: 'Orden sin seña', modulo: 'avisos' }
    const otro = { specs: [{ title: 'x', tags: ['H-SUP-15'], tests: [{ status: 'expected' }] }] }
    expect(juzgarHistorias([sinSena], otro)).toEqual([
      {
        que: 'H-SUP-15 · Orden sin seña',
        estado: 'sin probar',
        detalle:
          'la seña llega con Ventas (Entrega 3): todavía no hay una orden sin seña que avise',
      },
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

describe('porQueNoCorrio', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'historias-'))
  const bitacora = join(carpeta, 'historias.log')

  it('pone en la grilla la línea que dice qué salió mal', () => {
    writeFileSync(
      bitacora,
      [
        '[e2e:real] Backend en http://127.0.0.1:1 (log: x)',
        '[e2e:real] http://127.0.0.1:1/api/health no respondió a tiempo (timeout). Ver x',
        '',
      ].join('\n'),
    )
    expect(porQueNoCorrio(bitacora)).toBe(
      'http://127.0.0.1:1/api/health no respondió a tiempo (timeout). Ver x',
    )
  })

  it('sin causa escrita o sin bitácora lo dice igual', () => {
    writeFileSync(bitacora, '[e2e:real] Backend en http://127.0.0.1:1\n')
    expect(porQueNoCorrio(bitacora)).toBe('terminó sin reporte')
    expect(porQueNoCorrio(join(carpeta, 'no-esta.log'))).toBe('no dejó bitácora')
  })
})
