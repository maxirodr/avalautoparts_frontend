import { z } from 'zod'
import { nuevoUuid } from './uuid'

it('es un uuid versión 7 válido, único y ordenado por fecha', () => {
  const muchos = Array.from({ length: 200 }, () => nuevoUuid())
  expect(muchos.every((uuid) => z.uuidv7().safeParse(uuid).success)).toBe(true)
  expect(new Set(muchos).size).toBe(200)
  expect(nuevoUuid(1_000) < nuevoUuid(2_000)).toBe(true)
})
