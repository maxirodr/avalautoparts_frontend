import type { Escenario } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { crearAdministradorDeArea } from '../../../scripts/puerta/personas.ts'
import { ADMINISTRADOR_DE_AREA } from '../../../scripts/puerta/usuarios.ts'
import { ficha, preparar, rolConUuid, rolDescartable, uuidDe } from './datos.ts'

/**
 * Tildarle un permiso a un rol que tiene el administrador del área: nadie se da permisos a sí
 * mismo (ADR-004 §5). El rol es de su área y no es fijo, para que lo único que lo frene sea eso.
 */
export const tildarSuRol =
  (elegir: (mundo: Mundo) => Promise<string>, area: string): Escenario =>
  async ({ yo, mundo, unico }) => {
    const clave = await elegir(mundo)
    const uuid = await rolDescartable(mundo, { nombre: `Suyo ${unico}`, area })
    // Cada runner tiene su base: el administrador del área existe solo donde corre él, o se crea acá.
    await crearAdministradorDeArea(mundo)
    const administrador = await uuidDe(mundo, ADMINISTRADOR_DE_AREA)
    const antes = (await ficha(mundo, administrador)).roles.map((rol) => rol.uuid)
    const ruta = `/identidad/usuarios/${administrador}/roles`
    await preparar(mundo, (s) => s.put(ruta, { roles: [...antes, uuid] }))
    return {
      hacer: async () => [
        await yo.put('/identidad/matriz', { roles: [{ uuid, permisos: [clave] }] }),
      ],
      quedoHecho: async () => (await rolConUuid(mundo, uuid))?.permisos.includes(clave) === true,
      limpiar: () => preparar(mundo, (s) => s.put(ruta, { roles: antes })),
    }
  }
