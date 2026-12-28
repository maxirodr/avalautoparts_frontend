/** Qué pasa con los 04C de la compañía: se configura por compañía (§6.1). */
export const COSTO_04C = [
  { value: 'sin_costo', label: 'Sin costo' },
  { value: 'con_costo', label: 'Con costo' },
] as const

export const etiquetaDelCosto = (valor: string | null) =>
  COSTO_04C.find(({ value }) => value === valor)?.label ?? 'Sin definir'
