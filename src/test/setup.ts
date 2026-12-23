import { configure } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom no trae matchMedia: los tests arrancan como computadora.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (media: string) => ({
    matches: false,
    media,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }),
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})

// La máquina se comparte: con carga, lo que tarda en aparecer pasa el segundo por defecto.
configure({ asyncUtilTimeout: 5_000 })
