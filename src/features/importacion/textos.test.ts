import { motivoLegible } from './textos'

it('los avisos de la planilla del buscador se dicen en palabras', () => {
  expect(motivoLegible('ya_revisada')).toBe(
    'Una persona ya había revisado esa pieza con otro resultado: no se cambió',
  )
  expect(motivoLegible('piezas_sin_cargar')).toMatch(/se dan de alta desde el depósito/)
  expect(motivoLegible('pieza_sin_equivalencia')).toBe(
    'La pieza no coincide con una sola del catálogo',
  )
  expect(motivoLegible('invalido_cantidad')).toBe('«cantidad» no es válido')
})
