import { COMPROBANTE, ENTES, FECHA } from './campos'
import type { Carga } from './RegistrarDialog'

export const tenencia = (): Carga => ({
  titulo: 'Registrar estadía o flota',
  parte: 'tenencias',
  campos: [
    {
      nombre: 'tipo',
      label: 'En qué situación queda',
      tipo: 'lista',
      opciones: [
        { value: 'estadia', label: 'Estadía: lo tiene el cliente' },
        { value: 'flota', label: 'Flota: se lo queda Aval' },
      ],
    },
    { ...FECHA, label: 'Desde cuándo' },
    COMPROBANTE,
  ],
})
export const salidaDeTenencia = (uuid: string, tipo: string): Carga => ({
  titulo: `Registrar la salida de ${tipo.toLowerCase()}`,
  parte: `tenencias/${encodeURIComponent(uuid)}/salida`,
  campos: [{ ...FECHA, label: 'Fecha de salida' }, COMPROBANTE],
})
export const seguro = (uuid: string): Carga => ({
  titulo: 'Registrar un pago del seguro',
  parte: `tenencias/${encodeURIComponent(uuid)}/seguros`,
  campos: [
    { nombre: 'poliza', label: 'Póliza', tipo: 'texto', largo: 40 },
    { nombre: 'importe', label: 'Importe', tipo: 'importe' },
    { nombre: 'vence_el', label: 'Vence el', tipo: 'fecha', opcional: true },
    COMPROBANTE,
  ],
})

export const cuota = (): Carga => ({
  titulo: 'Cargar una cuota de patente',
  descripcion: 'El sistema avisa antes de que venza.',
  parte: 'cuotas',
  campos: [
    { nombre: 'ente', label: 'Quién la cobra', tipo: 'lista', opciones: ENTES },
    { nombre: 'periodo', label: 'Cuota', tipo: 'texto', largo: 20, hint: 'Por ejemplo, 3/2026.' },
    { nombre: 'importe', label: 'Importe', tipo: 'importe' },
    { nombre: 'vence_el', label: 'Vence el', tipo: 'fecha' },
  ],
})
export const pagoDeCuota = (uuid: string, periodo: string): Carga => ({
  titulo: `Pagar la cuota ${periodo}`,
  descripcion: 'Lo que la da por pagada es el comprobante.',
  parte: `cuotas/${encodeURIComponent(uuid)}/pago`,
  campos: [{ ...FECHA, label: 'Fecha del pago' }, COMPROBANTE],
})
export const multa = (): Carga => ({
  titulo: 'Registrar una multa',
  parte: 'multas',
  campos: [{ nombre: 'importe', label: 'Importe', tipo: 'importe' }, FECHA, COMPROBANTE],
})
