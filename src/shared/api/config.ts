/** Origen del backend; vacío = mismo origen (proxy de Vite en desarrollo). */
export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export const API_PREFIX = '/api/v1'
