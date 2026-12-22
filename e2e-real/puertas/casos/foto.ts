import { crc32, deflateSync } from 'node:zlib'

/** Un PNG de verdad, gris y apaisado (60×40): el backend lo lee y lo lleva a 3×2. */
export function pngDePrueba(): Buffer {
  const ancho = 60
  const alto = 40
  const fila = Buffer.concat([Buffer.from([0]), Buffer.alloc(ancho * 3, 0x80)])
  const pixeles = Buffer.concat(Array.from({ length: alto }, () => fila))
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(ancho, 0)
  cabecera.writeUInt32BE(alto, 4)
  cabecera.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo('IHDR', cabecera),
    trozo('IDAT', deflateSync(pixeles)),
    trozo('IEND', Buffer.alloc(0)),
  ])
}

function trozo(tipo: string, datos: Buffer): Buffer {
  const largo = Buffer.alloc(4)
  largo.writeUInt32BE(datos.length)
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos])
  const control = Buffer.alloc(4)
  control.writeUInt32BE(crc32(cuerpo))
  return Buffer.concat([largo, cuerpo, control])
}

/** El formulario con la foto, como lo manda la pantalla. */
export function conFoto(): FormData {
  const formulario = new FormData()
  formulario.append('foto', new Blob([pngDePrueba()], { type: 'image/png' }), 'foto.png')
  return formulario
}
