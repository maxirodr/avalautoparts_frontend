import type { ColumnaDeRol, Matriz, PermisoDeMatriz, RolDeMatriz } from './matrizApi'

/** Columnas tocadas en pantalla, por uuid de rol. Las que no están, valen lo del servidor. */
export type Edicion = Readonly<Record<string, ReadonlySet<string>>>

export function columnaActual(rol: RolDeMatriz, edicion: Edicion): ReadonlySet<string> {
  return edicion[rol.uuid] ?? new Set(rol.permisos)
}

export function alternar(rol: RolDeMatriz, clave: string, edicion: Edicion): Edicion {
  const columna = new Set(columnaActual(rol, edicion))
  if (columna.has(clave)) columna.delete(clave)
  else columna.add(clave)
  return { ...edicion, [rol.uuid]: columna }
}

function mismosPermisos(a: ReadonlySet<string>, b: readonly string[]): boolean {
  return a.size === new Set(b).size && b.every((clave) => a.has(clave))
}

/** Lo que se manda al guardar: la columna completa de cada rol que quedó distinta al servidor. */
export function cambiosParaGuardar(
  roles: readonly RolDeMatriz[],
  edicion: Edicion,
): ColumnaDeRol[] {
  return roles.flatMap((rol) => {
    const columna = edicion[rol.uuid]
    if (columna === undefined || mismosPermisos(columna, rol.permisos)) return []
    return [{ uuid: rol.uuid, permisos: [...columna].sort() }]
  })
}

/** Si el casillero se puede tildar: protegidos, roles de solo lectura y lo que el backend marca. */
export function celdaHabilitada(
  matriz: Matriz,
  rol: RolDeMatriz,
  permiso: PermisoDeMatriz,
): boolean {
  if (!rol.editable || !permiso.editable) return false
  if (permiso.protegido && !matriz.puede_tocar_protegidos) return false
  return !(rol.solo_lectura && permiso.tipo === 'escritura')
}

export interface GrupoDePermisos {
  area: string
  permisos: PermisoDeMatriz[]
}

const SIN_AREA = 'Otros'

/** Agrupa las filas por área, en el orden en que las manda el servidor. */
export function agruparPorArea(permisos: readonly PermisoDeMatriz[]): GrupoDePermisos[] {
  const grupos = new Map<string, PermisoDeMatriz[]>()
  for (const permiso of permisos) {
    const area = permiso.area ?? SIN_AREA
    const grupo = grupos.get(area) ?? []
    grupo.push(permiso)
    grupos.set(area, grupo)
  }
  return [...grupos].map(([area, items]) => ({ area, permisos: items }))
}
