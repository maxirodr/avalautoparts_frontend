import { z } from 'zod'
import { datos, salioBien } from '../../../../scripts/puerta/cliente.ts'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { Pantallas } from '../../../../scripts/puerta/pantalla.ts'

/** El borrador del alta del caso, con la misma clave que usa el formulario (useDraftRef). */
const RUTA = '/borradores/alta_caso/nuevo'
const ALTA = 'casos/nuevo'
const version = z.object({ version: z.number() }).nullable()

/**
 * Deja un borrador en el servidor, como si lo hubiera cargado en otra computadora: el formulario
 * lo trae al abrir. Quien no puede dar de alta un caso no puede guardarlo, y llega a la misma
 * dirección sin el formulario.
 */
async function conBorradorDelAlta({ yo, unico }: Contexto): Promise<string> {
  const antes = await yo.get(RUTA)
  if (!salioBien(antes)) return ALTA
  const payload = {
    version: 1,
    savedAt: new Date().toISOString(),
    value: { numero_siniestro: `S${unico}`.slice(0, 40) },
  }
  // Quien no puede guardarlo llega igual, sin borrador: lo que se mira es que no le aparezca.
  await yo.put(RUTA, { payload, version: datos(antes, version)?.version ?? 0 })
  return ALTA
}

// E1-IDE-09 (3): en la E1 la carga larga con borrador es el alta del caso; venta y consulta, en la E3.
const SOLO_EL_ALTA =
  'en la Entrega 1 la única carga con borrador en pantalla es el alta del caso (backlog E1-IDE-09 (3)); su carga larga llega con otra entrega'
const sinElAlta = (usuarios: string[]) =>
  Object.fromEntries(usuarios.map((usuario) => [usuario, SOLO_EL_ALTA]))

/** Retomar y descartar son del mismo formulario: no hay una lista aparte (sdr-final.md:637). */
export const borradores: Pantallas = {
  'borradores-listar': {
    noCuenta: 'de otra entrega',
    porque:
      'ninguna pantalla de la Entrega 1 lista los borradores: el acceso propio llega con ventas (sdr-final.md:264, backlog E3-VEN-05)',
  },
  // Al volver al alta, sigue desde lo último que se guardó (E1-IDE-09 (3), sdr-final.md:637).
  'borrador-ver': {
    camino: conBorradorDelAlta,
    control: (page) => page.getByText('Seguís desde lo último que se guardó.'),
    sinPantalla: sinElAlta([
      'predio',
      'buscador',
      'vendedor',
      'deposito',
      'facturacion',
      'supervision',
      'sistema',
      'solo-lectura',
      'multirol',
      'otra-sucursal',
    ]),
  },
  'borrador-descartar': {
    camino: conBorradorDelAlta,
    control: (page) => page.getByRole('button', { name: 'Empezar de nuevo', exact: true }),
    sinPantalla: sinElAlta(['predio', 'multirol']),
  },
  'borrador-guardar-recepcion': {
    noCuenta: 'fuera de esta entrega',
    porque:
      'la recepción no tiene borrador en pantalla: la Entrega 1 lo deja solo en el alta del caso (backlog E1-IDE-09 (3)) y ninguna entrega lo suma (DH-31)',
  },
}
