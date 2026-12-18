/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origen del backend. Vacío en desarrollo: el proxy de Vite atiende /api y /sanctum. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
