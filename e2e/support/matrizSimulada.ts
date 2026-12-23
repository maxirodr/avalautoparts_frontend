import type { Route } from '@playwright/test'
import { responder } from './mockApi'

/** Una matriz chica e inventada para los E2E del panel de permisos. */
export function matrizInicial() {
  return {
    puede_tocar_protegidos: false,
    es_administrador_general: false,
    puede_editar: true,
    por_area: false,
    roles: [
      {
        uuid: 'rol-admin',
        nombre: 'Administrador',
        area: 'Sistema',
        fijo: true,
        solo_lectura: false,
        externo: false,
        activo: true,
        editable: true,
        personas: 1,
        permisos: ['casos.ver', 'identidad.roles'],
      },
      {
        uuid: 'rol-vendedor',
        nombre: 'Vendedor',
        area: 'Ventas',
        fijo: false,
        solo_lectura: false,
        externo: false,
        activo: true,
        editable: true,
        personas: 3,
        permisos: ['casos.ver', 'ventas.crear'],
      },
    ],
    permisos: [
      {
        clave: 'casos.ver',
        modulo: 'casos',
        descripcion: 'Ver el caso del vehículo y su ficha',
        tipo: 'lectura',
        protegido: false,
        area: 'Vehículos, trámite y predio',
        editable: true,
      },
      {
        clave: 'casos.complicado',
        modulo: 'casos',
        descripcion: 'Marcar «caso complicado»',
        tipo: 'escritura',
        protegido: true,
        area: 'Vehículos, trámite y predio',
        editable: false,
      },
      {
        clave: 'ventas.crear',
        modulo: 'ventas',
        descripcion: 'Armar la venta y tomar la seña',
        tipo: 'escritura',
        protegido: false,
        area: 'Órdenes, ventas y facturación',
        editable: true,
      },
      {
        clave: 'identidad.roles',
        modulo: 'identidad',
        descripcion: 'Crear roles y tildar qué ve y qué hace cada uno',
        tipo: 'escritura',
        protegido: false,
        area: 'Panel y sistema',
        editable: true,
      },
    ],
  }
}

export type MatrizSimulada = ReturnType<typeof matrizInicial>

/** Manejadores de `identidad/matriz`; `guardados` registra cada PUT para verificarlo. */
export function manejadoresDeMatriz(matriz: MatrizSimulada, guardados: unknown[]) {
  return {
    'GET /identidad/matriz': (route: Route) => responder(route, 200, { data: matriz }),
    'PUT /identidad/matriz': (route: Route, body: unknown) => {
      guardados.push(body)
      const roles: unknown =
        typeof body === 'object' && body !== null ? Reflect.get(body, 'roles') : null
      if (Array.isArray(roles)) {
        const cambios: unknown[] = roles
        for (const cambio of cambios) {
          if (typeof cambio !== 'object' || cambio === null) continue
          const uuid: unknown = Reflect.get(cambio, 'uuid')
          const permisos: unknown = Reflect.get(cambio, 'permisos')
          const rol = matriz.roles.find((item) => item.uuid === uuid)
          if (rol !== undefined && Array.isArray(permisos)) {
            rol.permisos = permisos.filter((clave): clave is string => typeof clave === 'string')
          }
        }
      }
      return responder(route, 200, {
        data: matriz,
        message: 'Se guardaron los cambios. Rigen desde ahora.',
      })
    },
  }
}
