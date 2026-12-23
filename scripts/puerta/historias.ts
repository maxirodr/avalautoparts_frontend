import type { ChildProcess } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import { deOtraEntrega, entregasDelBacklog, type EntregaDeLaHistoria } from './entregas.ts'
import { DUENO_DE_LA_HISTORIA, SIN_PRUEBA_POSIBLE } from './historiasDeclaradas.ts'
import { correrHijo } from './hijo.ts'
import type { Comprobacion } from './informe.ts'
import { SIN_LIMITES } from './reparto.ts'

/** Una historia de usuario de docs/historias del backend. */
export interface Historia {
  id: string
  titulo: string
  /** El módulo que la cierra: el declarado; si no, el primero que nombra y no solo lee; si no, el primero. */
  modulo: string | null
  /** Por qué la cierra otro módulo que el de su lista, si es así. */
  porque?: string
  /** La entrega según el backlog. */
  entrega?: EntregaDeLaHistoria
  /** Hay backlog y no la nombra: cuenta igual, y el informe lo dice. */
  sinBacklog?: true
}

export function leerHistorias(markdown: string): Historia[] {
  return markdown.split(/^## (?=H-)/m).flatMap((parte) => {
    const cabeza = /^(H-[A-Z]+-\d+) · (.+)$/m.exec(parte)
    if (cabeza === null) return []
    const [, id = '', titulo = ''] = cabeza
    const modulos = /\*\*Módulos que toca:\*\* (.+)$/m.exec(parte)?.[1]?.split(',') ?? []
    const propio = modulos.find((modulo) => !modulo.includes('(lee)')) ?? modulos[0]
    const nombre = propio?.replace('(lee)', '').trim().toLowerCase() ?? null
    const declarado = DUENO_DE_LA_HISTORIA[id]
    if (declarado === undefined || declarado.modulo === nombre) {
      return [{ id, titulo: titulo.trim(), modulo: nombre }]
    }
    const porque = `la cierra ${declarado.modulo} y no ${nombre ?? 'ninguno'}: ${declarado.porque}`
    return [{ id, titulo: titulo.trim(), modulo: declarado.modulo, porque }]
  })
}

/** Las historias que cierra el módulo, con su entrega según el backlog (`../backlog.md`). */
export function historiasDelModulo(carpeta: string, modulo: string): Historia[] {
  const backlog = resolve(carpeta, '..', 'backlog.md')
  const entregas = existsSync(backlog)
    ? entregasDelBacklog(readFileSync(backlog, 'utf8'))
    : new Map<string, EntregaDeLaHistoria>()
  return readdirSync(carpeta)
    .filter((archivo) => archivo.endsWith('.md'))
    .flatMap((archivo) => leerHistorias(readFileSync(resolve(carpeta, archivo), 'utf8')))
    .filter((historia) => historia.modulo === modulo)
    .map((historia) => {
      const entrega = entregas.get(historia.id)
      if (entrega !== undefined) return { ...historia, entrega }
      return entregas.size === 0 ? historia : { ...historia, sinBacklog: true as const }
    })
}

const nombreDe = ({ id, titulo, porque, sinBacklog }: Historia): string => {
  const notas = [
    porque,
    sinBacklog === true ? 'no figura en el backlog: cuenta igual' : null,
  ].filter((nota) => nota != null)
  return notas.length === 0 ? `${id} · ${titulo}` : `${id} · ${titulo} (${notas.join('; ')})`
}

/** Las de otra entrega no se corren: quedan aparte, con la cita del backlog. */
export function separarPorEntrega(historias: Historia[]): {
  propias: Historia[]
  ajenas: Comprobacion[]
} {
  const ajenas = historias.flatMap((historia): Comprobacion[] => {
    const detalle = deOtraEntrega(historia.entrega)
    return detalle === null ? [] : [{ que: nombreDe(historia), estado: 'de otra entrega', detalle }]
  })
  const propias = historias.filter(({ entrega }) => deOtraEntrega(entrega) === null)
  return { propias, ajenas }
}

const pruebaSchema = z.object({
  title: z.string(),
  tags: z.array(z.string()),
  tests: z.array(z.object({ status: z.string() })),
})
type Prueba = z.infer<typeof pruebaSchema>
interface Grupo {
  specs?: Prueba[] | undefined
  suites?: Grupo[] | undefined
}
const grupoSchema: z.ZodType<Grupo> = z.lazy(() =>
  z.object({
    specs: z.array(pruebaSchema).optional(),
    suites: z.array(grupoSchema).optional(),
  }),
)

const pruebasDe = (grupo: Grupo): Prueba[] => [
  ...(grupo.specs ?? []),
  ...(grupo.suites ?? []).flatMap(pruebasDe),
]

/** Cada historia con lo que dieron sus pruebas. Sin prueba, o con una salteada, no está probada. */
export function juzgarHistorias(historias: Historia[], reporte: unknown): Comprobacion[] {
  const pruebas = pruebasDe(grupoSchema.parse(reporte))
  return historias.map((historia) => {
    const { id } = historia
    const que = nombreDe(historia)
    const imposible = SIN_PRUEBA_POSIBLE[id]
    if (imposible !== undefined) return { que, estado: 'sin probar', detalle: imposible }
    const suyas = pruebas.filter(({ tags }) => tags.includes(id))
    if (suyas.length === 0) {
      return { que, estado: 'sin probar', detalle: 'no hay una prueba que la recorra' }
    }
    const estados = suyas.flatMap(({ tests }) => tests.map(({ status }) => status))
    const nombres = suyas.map(({ title }) => title).join(' · ')
    if (estados.includes('skipped') || estados.length === 0) {
      return { que, estado: 'sin probar', detalle: `se salteó: ${nombres}` }
    }
    const paso = estados.every((estado) => estado === 'expected')
    return { que, estado: paso ? 'bien' : 'falla', detalle: nombres }
  })
}

const sinCorrer = (historias: Historia[], detalle: string): Comprobacion[] =>
  historias.map((historia) => ({ que: nombreDe(historia), estado: 'sin probar', detalle }))

interface TrabajoDeHistorias {
  modulo: string
  historias: Historia[]
  trabajo: string
  pedidas: boolean
}

/** Corre las pruebas de e2e-real marcadas con las historias del módulo, sobre una base nueva. */
export async function correrHistorias(
  { modulo, historias: todas, trabajo, pedidas }: TrabajoDeHistorias,
  enMarcha: Set<ChildProcess>,
  decir: (texto: string) => void,
): Promise<Comprobacion[]> {
  const { propias: historias, ajenas } = separarPorEntrega(todas)
  if (historias.length === 0) return ajenas
  if (!pedidas) return [...sinCorrer(historias, 'no se pidió correrla'), ...ajenas]
  const reporte = resolve(trabajo, 'historias.json')
  const bitacora = resolve(trabajo, 'historias.log')
  rmSync(reporte, { force: true })
  decir(`Historias: ${historias.length} (ver ${bitacora})`)
  await correrHijo({
    script: 'e2e-real/main.ts',
    args: [`--grep=@(${historias.map(({ id }) => id).join('|')})(?!\\d)`, '--reporter=list,json'],
    env: {
      BCRYPT_ROUNDS: SIN_LIMITES.BCRYPT_ROUNDS,
      E2E_SUFFIX: `p${modulo.slice(0, 14)}h`,
      PLAYWRIGHT_JSON_OUTPUT_FILE: reporte,
    },
    bitacora,
    enMarcha,
  })
  if (!existsSync(reporte)) {
    const causa = `no se pudo correr: ${porQueNoCorrio(bitacora)} (ver ${bitacora})`
    return [...sinCorrer(historias, causa), ...ajenas]
  }
  return [...juzgarHistorias(historias, JSON.parse(readFileSync(reporte, 'utf8'))), ...ajenas]
}

/** La última línea de la bitácora que dice qué salió mal: la causa va en la grilla, no solo la ruta. */
export function porQueNoCorrio(bitacora: string): string {
  if (!existsSync(bitacora)) return 'no dejó bitácora'
  const lineas = readFileSync(bitacora, 'utf8').split(/\r?\n/)
  const causa = lineas.findLast((linea) => /no respondió|terminó \(código|Error/.test(linea))
  return causa === undefined
    ? 'terminó sin reporte'
    : causa.replace(/^\[e2e:real\]\s*/, '').slice(0, 200)
}
