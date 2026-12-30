/** Marcar o desmarcar una, sin tocar el resto. */
export function alternar(marcadas: ReadonlySet<string>, uuid: string, marcada: boolean) {
  const nuevas = new Set(marcadas)
  if (marcada) nuevas.add(uuid)
  else nuevas.delete(uuid)
  return nuevas
}
