import { leToca, type AccionEsperada, type Esperado } from './esperado.ts'
import type { Celda, Estado } from './veredicto.ts'

/** Algo más que la grilla: un hecho a favor o en contra (la sesión que se corta, una historia). */
export interface Comprobacion {
  que: string
  estado: 'bien' | 'falla' | 'sin probar'
  detalle: string | null
}

export interface DatosDelInforme {
  fecha: string
  commits: { front: string; backend: string }
  esperado: Esperado
  usuarios: string[]
  huecos: string[]
  acciones: Celda[]
  pantallas: Celda[]
  comprobaciones: Comprobacion[]
  historias: Comprobacion[]
}

const TEXTO: Record<Estado, string> = {
  hizo: 'hizo',
  rechazado: 'rechazado bien',
  'frenado por regla': 'frenado por regla',
  vacio: 'no ve nada',
  'solo lo propio': 'solo lo propio',
  falla: '**FALLA**',
  'contradicción 404': '**contradicción 404**',
  'sin probar': 'sin probar',
  'sin definir': 'sin definir',
}
const VERDES: Estado[] = ['hizo', 'rechazado', 'frenado por regla', 'vacio', 'solo lo propio']
const ESTADOS: Estado[] = [...VERDES, 'falla', 'contradicción 404', 'sin probar', 'sin definir']

/** Todas las celdas que tiene que haber: la que nadie corrió queda "sin probar", nunca ausente. */
export function completar(
  celdas: Celda[],
  acciones: AccionEsperada[],
  usuarios: string[],
): Celda[] {
  return acciones.flatMap((accion) =>
    usuarios
      .filter((usuario) => leToca(accion, usuario))
      .map((usuario): Celda => {
        const corrida = celdas.find((c) => c.accion === accion.id && c.usuario === usuario)
        if (corrida !== undefined) return corrida
        const esperado = accion.puede[usuario] ?? 'sin definir'
        const estado = esperado === 'sin definir' ? 'sin definir' : 'sin probar'
        return { accion: accion.id, usuario, esperado, estado, detalle: 'no se corrió' }
      }),
  )
}

/** Verde solo si está todo probado, todo bien y nadie quedó con cero celdas. */
export function esVerde(datos: DatosDelInforme): boolean {
  const celdas = [...datos.acciones, ...datos.pantallas]
  return (
    datos.huecos.length === 0 &&
    datos.usuarios.length > 0 &&
    datos.usuarios.every((usuario) => datos.acciones.some((celda) => celda.usuario === usuario)) &&
    celdas.every(({ estado }) => VERDES.includes(estado)) &&
    [...datos.comprobaciones, ...datos.historias].every(({ estado }) => estado === 'bien')
  )
}

const limpio = (texto: string): string => texto.replaceAll('|', '\\|').replaceAll(/\s*\n\s*/g, ' ')
const fila = (celdas: string[]): string => `| ${celdas.map(limpio).join(' | ')} |`
const tabla = (titulos: string[], filas: string[][]): string[] => [
  fila(titulos),
  fila(titulos.map(() => '---')),
  ...filas.map(fila),
]

export function totales(celdas: Celda[]): string {
  return ESTADOS.map(
    (estado) =>
      `${TEXTO[estado].replaceAll('*', '')}: ${celdas.filter((c) => c.estado === estado).length}`,
  ).join(' · ')
}

function grilla(titulo: string, celdas: Celda[], datos: DatosDelInforme): string[] {
  const acciones = datos.esperado.acciones.filter(({ id }) => celdas.some((c) => c.accion === id))
  if (acciones.length === 0) return []
  const filas = acciones.map((accion) => [
    accion.accion,
    ...datos.usuarios.map((usuario) => {
      const celda = celdas.find((c) => c.accion === accion.id && c.usuario === usuario)
      return leToca(accion, usuario) ? TEXTO[celda?.estado ?? 'sin probar'] : '—'
    }),
  ])
  return [
    `## ${titulo}`,
    '',
    totales(celdas),
    '',
    ...tabla(['Acción', ...datos.usuarios], filas),
    '',
  ]
}

function pendientes(datos: DatosDelInforme, estado: Estado, titulo: string): string[] {
  const filas = [
    ...datos.acciones.map((celda) => ({ celda, donde: 'llamada directa' })),
    ...datos.pantallas.map((celda) => ({ celda, donde: 'pantalla' })),
  ]
    .filter(({ celda }) => celda.estado === estado)
    .map(({ celda, donde }) => {
      const accion = datos.esperado.acciones.find(({ id }) => id === celda.accion)
      const esperado = `${celda.esperado} (${accion?.fuente ?? '—'})`
      return [accion?.accion ?? celda.accion, celda.usuario, donde, esperado, celda.detalle ?? '—']
    })
  if (filas.length === 0) return []
  return [
    `## ${titulo}`,
    '',
    ...tabla(['Acción', 'Usuario', 'Dónde', '¿Tenía que poder?', 'Qué pasó'], filas),
    '',
  ]
}

function lista(titulo: string, comprobaciones: Comprobacion[]): string[] {
  if (comprobaciones.length === 0) return []
  const filas = comprobaciones.map(({ que, estado, detalle }) => [
    que,
    estado === 'falla' ? '**FALLA**' : estado,
    detalle ?? '—',
  ])
  return [`## ${titulo}`, '', ...tabla(['Qué', 'Resultado', 'Detalle'], filas), '']
}

export function armarInforme(datos: DatosDelInforme): string {
  const huecos = datos.huecos.map((hueco) => `- ${hueco}`)
  return [
    `# Puerta de ${datos.esperado.modulo}: ${esVerde(datos) ? 'PASÓ' : 'NO PASÓ'}`,
    '',
    `- Fecha: ${datos.fecha}`,
    `- Front: ${datos.commits.front}`,
    `- Backend: ${datos.commits.backend}`,
    `- Usuarios: ${datos.usuarios.length} · Acciones: ${datos.esperado.acciones.length}`,
    `- Llamadas directas — ${totales(datos.acciones)}`,
    `- Pantallas — ${totales(datos.pantallas)}`,
    '',
    'Lo escribe `npm run puerta` del front: no se edita a mano.',
    '',
    ...(huecos.length === 0 ? [] : ['## Falta cubrir', '', ...huecos, '']),
    ...grilla('Usuarios por acción: llamadas directas', datos.acciones, datos),
    ...grilla('Usuarios por acción: pantallas', datos.pantallas, datos),
    ...pendientes(datos, 'falla', 'Fallas'),
    ...pendientes(datos, 'contradicción 404', 'Contradicciones: 404 donde se espera 401 o 403'),
    ...pendientes(datos, 'sin probar', 'Sin probar'),
    ...pendientes(datos, 'sin definir', 'Sin definir'),
    ...lista('Comprobaciones', datos.comprobaciones),
    ...lista('Historias', datos.historias),
  ].join('\n')
}
