import type { SelectOption } from '@/shared/ui/SelectField'
import type { Expediente, TramiteImpositivo } from '../api/casos08Api'
import { COMPROBANTE, ENTES, FECHA, type Campo } from './campos'
import type { Carga } from './RegistrarDialog'

const radicacion = (provincias: readonly SelectOption[]): Campo[] => [
  { nombre: 'registro', label: 'Registro', tipo: 'texto', largo: 80 },
  { nombre: 'provincia_id', label: 'Provincia', tipo: 'lista', opciones: provincias },
  { nombre: 'ente', label: 'Quién cobra la patente', tipo: 'lista', opciones: ENTES },
]

export const compra = (): Carga => ({
  titulo: 'Registrar la factura de compra',
  descripcion: 'La autofactura se sigue haciendo en papel: acá queda registrada.',
  parte: 'compras',
  campos: [
    {
      nombre: 'tipo',
      label: 'Cuál es',
      tipo: 'lista',
      opciones: [
        { value: 'factura_compania', label: 'Factura de la compañía' },
        { value: 'factura_vendedor', label: 'Factura del vendedor' },
        { value: 'autofactura', label: 'Autofactura' },
      ],
    },
    { nombre: 'numero', label: 'Número', tipo: 'texto', largo: 30 },
    FECHA,
    COMPROBANTE,
  ],
})

export const venta = (): Carga => ({
  titulo: 'Registrar a quién se le vendió',
  parte: 'venta',
  campos: [
    { nombre: 'comprador', label: 'Nombre completo del cliente', tipo: 'texto', largo: 160 },
    { ...FECHA, label: 'Fecha de la venta' },
    COMPROBANTE,
  ],
})

/** Qué transferencia toca, según por dónde va el vehículo y lo que ya se hizo. */
export function transferenciaQueToca({ camino, transferencias }: Expediente): string {
  if (camino?.valor !== 'largo') return 'directa_comprador'
  return transferencias.some(({ tipo }) => tipo.valor === 'a_aval') ? 'a_cliente' : 'a_aval'
}
export const transferencia = (
  expediente: Expediente,
  provincias: readonly SelectOption[],
): Carga => ({
  titulo: 'Registrar la transferencia',
  descripcion: 'Con la radicación nueva, el sistema propone los trámites impositivos.',
  parte: 'transferencias',
  campos: [
    {
      nombre: 'tipo',
      label: 'A nombre de quién queda',
      tipo: 'lista',
      inicial: transferenciaQueToca(expediente),
      opciones: [
        { value: 'a_aval', label: 'De Aval' },
        { value: 'a_cliente', label: 'Del cliente que lo compró' },
        { value: 'directa_comprador', label: 'Del comprador, sin pasar por Aval' },
      ],
    },
    {
      nombre: 'comprador',
      label: 'Nombre completo del comprador',
      tipo: 'texto',
      largo: 160,
      siempreQue: { campo: 'tipo', vale: 'directa_comprador' },
    },
    ...radicacion(provincias),
    FECHA,
    { ...COMPROBANTE, label: 'Título (PDF o foto)' },
  ],
})

export const tramite = ({ uuid, tipo, ente }: TramiteImpositivo): Carga => ({
  titulo: 'Registrar el trámite impositivo',
  parte: `tramites/${encodeURIComponent(uuid)}`,
  campos: [
    {
      nombre: 'tipo',
      label: 'Qué trámite se hizo',
      tipo: 'lista',
      inicial: tipo.valor,
      opciones: [
        { value: 'baja', label: 'Baja' },
        { value: 'alta', label: 'Alta' },
        { value: 'cambio', label: 'Cambio' },
      ],
    },
    { nombre: 'ente', label: 'En qué ente', tipo: 'texto', largo: 80, inicial: ente ?? '' },
    FECHA,
    COMPROBANTE,
  ],
})

export const pasoDeExencion = (): Carga => ({
  titulo: 'Registrar un paso de la exención',
  parte: 'exencion/pasos',
  campos: [
    {
      nombre: 'paso',
      label: 'Qué pasó',
      tipo: 'lista',
      opciones: [
        { value: 'presentada', label: 'Se presentó' },
        { value: 'derivada_expediente', label: 'La derivaron a un expediente' },
        { value: 'resuelta', label: 'La resolvieron' },
      ],
    },
    {
      nombre: 'numero_tramite',
      label: 'Número de trámite',
      tipo: 'texto',
      largo: 40,
      siempreQue: { campo: 'paso', vale: 'presentada' },
    },
    {
      nombre: 'fecha_estimada',
      label: 'Fecha estimada de respuesta',
      tipo: 'fecha',
      opcional: true,
      hint: 'Si el acuse la trae, el sistema avisa cuando se pasan.',
      siempreQue: { campo: 'paso', vale: 'presentada' },
    },
    {
      nombre: 'expediente',
      label: 'Número de expediente',
      tipo: 'texto',
      largo: 60,
      siempreQue: { campo: 'paso', vale: 'derivada_expediente' },
    },
    FECHA,
    { ...COMPROBANTE, label: 'Correo del ente (PDF o foto)' },
  ],
})

export const denuncia = (): Carga => ({
  titulo: 'Registrar la denuncia de venta',
  parte: 'denuncia',
  campos: [FECHA, COMPROBANTE],
})
export const vueltaALaBaja = (): Carga => ({
  titulo: 'Volver al circuito de baja',
  descripcion:
    'El vehículo se desarma: no lleva factura de salida ni pasa a la cuenta corriente de un cliente. Queda quién lo decidió y cuándo.',
  parte: 'vuelve-a-la-baja',
  accion: 'Sí, vuelve a la baja',
  campos: [{ nombre: 'motivo', label: 'Motivo', tipo: 'texto', largo: 500 }],
})
