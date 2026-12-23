import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { PERMISOS_QUE_VEN_TRAMITES } from '@/features/tramites/permisosDeTramites'
import { rutaDelTramite } from '@/features/tramites/rutasDeTramites'

type Destino = (uuid: string, perfil: Perfil | null) => string | null

/**
 * A qué pantalla lleva cada aviso, según de qué trata (`sujeto.tipo` del servidor). Cada módulo
 * suma acá su destino cuando su pantalla existe: sin destino no hay enlace, nunca uno roto.
 */
const DESTINOS: ReadonlyMap<string, Destino> = new Map<string, Destino>([
  ['autorizacion', (uuid) => `/autorizaciones/${uuid}`],
  // Un aviso sobre otra persona le puede llegar a quien no la administra: ahí no hay a dónde ir.
  ['persona', (uuid, perfil) => (perfil?.administra_personas ? `/usuarios/${uuid}` : null)],
  // Al vendedor que lo pidió urgente le llega el aviso, pero el trámite lo ve administración.
  [
    'tramite',
    (uuid, perfil) =>
      PERMISOS_QUE_VEN_TRAMITES.some((permiso) => perfil?.permisos.includes(permiso))
        ? rutaDelTramite(uuid)
        : null,
  ],
])

export function rutaDelOrigen(
  sujeto: { tipo: string; uuid: string | null } | null,
  perfil: Perfil | null,
): string | null {
  if (sujeto === null || sujeto.uuid === null) return null
  return DESTINOS.get(sujeto.tipo)?.(encodeURIComponent(sujeto.uuid), perfil) ?? null
}
