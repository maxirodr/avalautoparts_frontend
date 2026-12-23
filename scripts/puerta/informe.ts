import { leToca, type AccionEsperada, type Esperado } from './esperado.ts'
import { ESTADOS, NO_CUENTAN, type Celda, type Estado } from './veredicto.ts'

/** Algo más que la grilla: un hecho a favor o en contra (la sesión que se corta, una historia). */
export interface Comprobacion {
  que: string
  /** «de otra entrega»: solo historias, según el backlog; no suma ni resta. */
  estado: 'bien' | 'falla' | 'sin probar' | 'de otra entrega'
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
  oculto: 'no lo ve: igual que inexistente',
  falla: '**FALLA**',
  'sin probar': 'sin probar',
  'sin definir': 'sin definir',
  'sin pantalla': 'sin pantalla',
  'de otra entrega': 'de otra entrega',
  'fuera de esta entrega': 'fuera de esta entrega',
  'sin acción opcional en esta entrega': 'sin acción opcional en esta entrega',
}
const VERDES: Estado[] = [
  'hizo',
  'rechazado',
  'frenado por regla',
  'vacio',
  'solo lo propio',
  'oculto',
]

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

/**
 * «Sin pantalla» se acepta solo si la llamada directa del mismo usuario y la misma acción hizo lo
 * que tenía que hacer: si no, es una falla y lo dice.
 */
export function respaldarSinPantalla(pantallas: Celda[], acciones: Celda[]): Celda[] {
  return pantallas.map((celda) => {
    if (celda.estado !== 'sin pantalla') return celda
    const llamada = acciones.find((c) => c.accion === celda.accion && c.usuario === celda.usuario)
    if (llamada?.estado === 'hizo') return celda
    const vio = llamada === undefined ? 'no se corrió' : TEXTO[llamada.estado].replaceAll('*', '')
    const detalle = `no tiene pantalla (${celda.detalle ?? 'sin razón'}) y su llamada directa: ${vio}`
    return { ...celda, estado: 'falla', detalle }
  })
}

/** Verde solo si está todo probado, todo bien y nadie quedó con cero celdas. */
const noCuenta = (estado: Estado): boolean => NO_CUENTAN.some((cual) => cual === estado)

export function esVerde(datos: DatosDelInforme): boolean {
  return (
    datos.huecos.length === 0 &&
    datos.usuarios.length > 0 &&
    datos.usuarios.every((usuario) => datos.acciones.some((celda) => celda.usuario === usuario)) &&
    datos.acciones.every(({ estado }) => VERDES.includes(estado) || noCuenta(estado)) &&
    respaldarSinPantalla(datos.pantallas, datos.acciones).every(
      ({ estado }) => VERDES.includes(estado) || estado === 'sin pantalla' || noCuenta(estado),
    ) &&
    datos.comprobaciones.every(({ estado }) => estado === 'bien') &&
    datos.historias.every(({ estado }) => estado === 'bien' || estado === 'de otra entrega')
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
    ...pendientes(datos, 'sin probar', 'Sin probar'),
    ...pendientes(datos, 'sin definir', 'Sin definir'),
    ...pendientes(datos, 'sin pantalla', 'Sin pantalla (la llamada pasó)'),
    ...lista('Comprobaciones', datos.comprobaciones),
    ...lista(
      'Historias',
      datos.historias.filter(({ estado }) => estado !== 'de otra entrega'),
    ),
    ...lista(
      'Historias de otra entrega (no cuentan)',
      datos.historias.filter(({ estado }) => estado === 'de otra entrega'),
    ),
  ].join('\n')
}
