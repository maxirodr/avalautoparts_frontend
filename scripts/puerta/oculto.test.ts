import { describe, expect, it } from 'vitest'
import type { Respuesta } from './cliente.ts'
import { diferenciaEntre } from './oculto.ts'

const respuesta = (codigo: number, texto: string): Respuesta => ({
  metodo: 'GET',
  camino: '/api/x',
  codigo,
  texto,
  tipo: 'application/json',
})

describe('la comparación con un id que no existe', () => {
  it('iguala el id de cada lado y compara el resto', () => {
    const ajeno = [respuesta(404, '{"message":"No existe a1"}')]
    const inexistente = [respuesta(404, '{"message":"No existe b2"}')]
    expect(diferenciaEntre(ajeno, 'a1', inexistente, 'b2')).toBeNull()
  })
  it('un código distinto es diferencia', () => {
    const ajeno = [respuesta(403, '{"message":"x"}')]
    expect(diferenciaEntre(ajeno, 'a1', [respuesta(404, '{"message":"x"}')], 'b2')).toContain('403')
  })
  it('un cuerpo distinto también', () => {
    const ajeno = [respuesta(404, '{"message":"Persona de Ventas"}')]
    const inexistente = [respuesta(404, '{"message":"No encontrado"}')]
    expect(diferenciaEntre(ajeno, 'a1', inexistente, 'b2')).not.toBeNull()
  })
  it('y otra cantidad de pedidos', () => {
    const ajeno = [respuesta(404, ''), respuesta(404, '')]
    expect(diferenciaEntre(ajeno, 'a1', [respuesta(404, '')], 'b2')).not.toBeNull()
  })
})
