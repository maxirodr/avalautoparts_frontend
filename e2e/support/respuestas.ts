import type { Route } from '@playwright/test'
import { responder } from './mockApi'

/** Un dato solo, o una página con todo lo que hay, en el sobre de la API. */
export const dato = (data: unknown) => (route: Route) => responder(route, 200, { data })
export const lista = (data: unknown[]) => (route: Route) =>
  responder(route, 200, {
    data,
    meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1 },
  })
