import type { Recorte } from '../api/fichaApi'

export interface Tamanio {
  ancho: number
  alto: number
}

/** Lo que se mueve en la pantalla, en porcentaje: cuánto de la foto entra y hacia dónde se corre. */
export interface Ajuste {
  tamanio: number
  horizontal: number
  vertical: number
}

export const AJUSTE_INICIAL: Ajuste = { tamanio: 100, horizontal: 50, vertical: 50 }

/** El recuadro 3×2 que corresponde al ajuste, en píxeles de la foto original y siempre adentro. */
export function recorteDe(foto: Tamanio, { tamanio, horizontal, vertical }: Ajuste): Recorte {
  const anchoMaximo = Math.min(foto.ancho, (foto.alto * 3) / 2)
  const ancho = Math.max(1, Math.floor((anchoMaximo * tamanio) / 100))
  const alto = Math.max(1, Math.min(foto.alto, Math.round((ancho * 2) / 3)))
  return {
    x: Math.floor(((foto.ancho - ancho) * horizontal) / 100),
    y: Math.floor(((foto.alto - alto) * vertical) / 100),
    ancho,
    alto,
  }
}
