/** Las claves que manda el servidor en `detalle`, con las palabras de la pantalla. */
const NOMBRES: Record<string, string> = {
  persona: 'Persona',
  permiso: 'Acceso',
  rol: 'Rol',
  area: 'Área',
  agregados: 'Sumó',
  quitados: 'Quitó',
  antes: 'Antes',
  despues: 'Después',
  nombre: 'Nombre',
  usuario: 'Usuario',
  email: 'Correo',
  activo: 'Con acceso',
  roles: 'Roles',
  sucursales: 'Sucursales',
  efecto: 'Cambio',
  motivo: 'Motivo',
}

const VALORES: Record<string, string> = {
  concede: 'le suma el acceso',
  quita: 'le quita el acceso',
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function texto(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '—'
  if (typeof valor === 'boolean') return valor ? 'sí' : 'no'
  if (Array.isArray(valor)) return valor.length === 0 ? '—' : valor.map(texto).join(', ')
  if (esObjeto(valor)) return renglones(valor).join(' · ')
  return typeof valor === 'string' ? (VALORES[valor] ?? valor) : JSON.stringify(valor)
}

/** Lo que cambió, legible: solo lo que tiene nombre para mostrar, nunca una clave interna. */
function renglones(detalle: Record<string, unknown>): string[] {
  return Object.entries(detalle).flatMap(([clave, valor]) => {
    const nombre = NOMBRES[clave]
    return nombre === undefined ? [] : [`${nombre}: ${texto(valor)}`]
  })
}

/** Entre un antes y un después muestra solo lo que cambió. */
export function detalleLegible(detalle: Record<string, unknown> | null): string[] {
  if (detalle === null) return []
  const { antes, despues } = detalle
  if (!esObjeto(antes) || !esObjeto(despues)) return renglones(detalle)
  const cambiadas = Object.keys(despues).filter(
    (clave) => JSON.stringify(antes[clave]) !== JSON.stringify(despues[clave]),
  )
  const recortar = (foto: Record<string, unknown>) =>
    Object.fromEntries(cambiadas.map((clave) => [clave, foto[clave]]))
  return renglones({ ...detalle, antes: recortar(antes), despues: recortar(despues) })
}
