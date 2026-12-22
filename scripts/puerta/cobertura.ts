import { usuariosDe, type Esperado } from './esperado.ts'
import { ADMINISTRADOR_DE_AREA } from './usuarios.ts'

interface QueHay {
  esperado: Esperado
  /** Nombres de las rutas registradas en el backend. */
  rutas: string[]
  /** Acciones con escenario en e2e-real/puertas/<modulo>.ts. */
  escenarios: string[]
}

/** Lo que impide decir que el módulo está probado entero. Vacío = la grilla cubre todo. */
export function huecosDeCobertura({ esperado, rutas, escenarios }: QueHay): string[] {
  const { acciones } = esperado
  const usuarios = usuariosDe(esperado)
  const nombradas = new Set(acciones.flatMap((accion) => accion.rutas))
  const delModulo = rutas.filter((ruta) => esperado.rutas.some((raiz) => ruta.startsWith(raiz)))
  const ids = acciones.map(({ id }) => id)
  return [
    ...esperado.rutas
      .filter((raiz) => !rutas.some((ruta) => ruta.startsWith(raiz)))
      .map((raiz) => `Ninguna ruta registrada empieza con «${raiz}».`),
    ...delModulo
      .filter((ruta) => !nombradas.has(ruta))
      .map((ruta) => `La ruta «${ruta}» no tiene ninguna acción en lo esperado.`),
    ...acciones.flatMap((accion) =>
      accion.rutas
        .filter((ruta) => !rutas.includes(ruta))
        .map((ruta) => `«${accion.id}» nombra la ruta «${ruta}», que ya no existe.`),
    ),
    ...acciones
      .filter(({ rutas: propias, pantalla }) => propias.length === 0 && !pantalla)
      .map(({ id }) => `«${id}» no tiene ruta ni pantalla: no hay cómo probarla.`),
    ...acciones
      .filter(({ id, rutas: propias }) => propias.length > 0 && !escenarios.includes(id))
      .map(({ id }) => `«${id}» no tiene escenario.`),
    ...escenarios
      .filter((id) => !ids.includes(id))
      .map((id) => `El escenario «${id}» no corresponde a ninguna acción de lo esperado.`),
    ...acciones.flatMap(({ id, puede }) =>
      usuarios
        .filter((usuario) => usuario !== ADMINISTRADOR_DE_AREA && !(usuario in puede))
        .map((usuario) => `«${id}» no dice qué pasa con ${usuario}.`),
    ),
    ...acciones.flatMap(({ id, puede }) =>
      Object.keys(puede)
        .filter((usuario) => !usuarios.includes(usuario))
        .map((usuario) => `«${id}» nombra a «${usuario}», que no es un usuario de prueba.`),
    ),
    ...acciones
      .filter(({ puede, regla }) => regla === undefined && Object.values(puede).includes('regla'))
      .map(({ id }) => `«${id}» dice «regla» y no nombra cuál.`),
    ...ids
      .filter((id, i) => ids.indexOf(id) !== i)
      .map((id) => `«${id}» está repetida en lo esperado.`),
  ]
}
