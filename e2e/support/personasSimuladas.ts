import type { Route } from '@playwright/test'
import { SUCURSALES } from './fixtures'
import { responder } from './mockApi'

function campo(body: unknown, nombre: string): unknown {
  return typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined
}

function textos(valor: unknown): string[] {
  if (!Array.isArray(valor)) return []
  const items: unknown[] = valor
  return items.filter((item): item is string => typeof item === 'string')
}

const ROLES = [
  { uuid: 'rol-buscador', nombre: 'Buscador' },
  { uuid: 'rol-vendedor', nombre: 'Vendedor' },
]

/** Una persona inventada: `editar`, `roles` y `ajustes` la cambian como lo haría el servidor. */
function personaInicial() {
  return {
    uuid: 'per-1',
    nombre: 'Persona Prueba',
    usuario: 'persona.prueba',
    email: 'persona@e2e.test',
    area: { uuid: 'area-ventas', nombre: 'Ventas' },
    roles: [{ uuid: 'rol-vendedor', nombre: 'Vendedor' }],
    sucursales: SUCURSALES.slice(0, 1),
    ultimo_acceso_at: null,
    activo: true,
    editable: true,
    ajustes: [],
    permisos: ['ventas.crear'],
    administra_areas: [],
  }
}

/** Manejadores de `identidad/usuarios`; `mandados` registra cada escritura para verificarla. */
export function manejadoresDePersonas(mandados: { clave: string; body: unknown }[]) {
  let persona = personaInicial()
  const anotar = (clave: string, body: unknown) => {
    mandados.push({ clave, body })
  }
  return {
    'GET /identidad/usuarios': (route: Route) =>
      responder(route, 200, {
        data: [persona],
        meta: { current_page: 1, per_page: 25, total: 1, last_page: 1 },
      }),
    'GET /identidad/usuarios/resumen': (route: Route) =>
      responder(route, 200, {
        data: {
          con_acceso: 1,
          sin_acceso: 0,
          todas: 1,
          por_sucursal: SUCURSALES.map((sucursal) => ({ ...sucursal, personas: 0 })),
        },
      }),
    'GET /identidad/usuarios/opciones': (route: Route) =>
      responder(route, 200, {
        data: {
          areas: [{ uuid: 'area-ventas', nombre: 'Ventas', asignable: true }],
          roles: ROLES.map((rol) => ({ ...rol, activo: true, asignable: true })),
          sucursales: SUCURSALES,
          permisos: [
            {
              clave: 'stock.consultar',
              descripcion: 'Consultar el stock',
              area: 'Depósito',
              protegido: false,
              ajustable: true,
            },
          ],
          es_administrador_general: true,
        },
      }),
    'GET /identidad/usuarios/per-1': (route: Route) => responder(route, 200, { data: persona }),
    'POST /identidad/usuarios': (route: Route, body: unknown) => {
      anotar('POST', body)
      return responder(route, 201, {
        data: persona,
        message: `Se dio de alta a ${String(campo(body, 'nombre'))}. Le llegó un correo para elegir su contraseña.`,
      })
    },
    'PATCH /identidad/usuarios/per-1': (route: Route, body: unknown) => {
      anotar('PATCH', body)
      const activo = campo(body, 'activo')
      if (typeof activo === 'boolean') persona = { ...persona, activo }
      return responder(route, 200, { data: persona, message: 'Se guardaron los cambios.' })
    },
    'PUT /identidad/usuarios/per-1/roles': (route: Route, body: unknown) => {
      anotar('PUT roles', body)
      const elegidos = textos(campo(body, 'roles'))
      persona = { ...persona, roles: ROLES.filter(({ uuid }) => elegidos.includes(uuid)) }
      return responder(route, 200, { data: persona, message: 'Se guardaron los roles.' })
    },
  }
}
