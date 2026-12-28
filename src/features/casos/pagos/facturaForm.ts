import { z } from 'zod'
import { centavosDe, importeEditable } from '@/shared/format/dinero'
import type { Factura, FacturaPedida } from '../api/pagosApi'
import { archivoOpcionalSchema } from '../componentes/archivoElegido'
import { importeOpcional } from '../traslados/viaje'
import { fechaObligatoria, importeObligatorio } from './importe'

export const TIPOS_DE_FACTURA = ['A', 'B', 'C', 'M'].map((letra) => ({
  value: `F${letra}`,
  label: `Factura ${letra}`,
}))
export const nombreDeFactura = (tipo: string, numero: string) => {
  const conocida = TIPOS_DE_FACTURA.find(({ value }) => value === tipo)
  return `${conocida?.label ?? tipo} ${numero}`
}

export const facturaFormSchema = z
  .object({
    compania: z.string(),
    emisor: z.string().trim().max(160, 'Puede tener hasta 160 letras.'),
    tipo_comprobante: z.string().min(1, 'Elegí el tipo de comprobante.'),
    numero: z.string().trim().min(1, 'Escribí el número de la factura.').max(20),
    fecha: fechaObligatoria,
    importe_total: importeObligatorio,
    sin_detalle: z.boolean(),
    casos: z.array(z.object({ caso: z.string(), nombre: z.string(), importe: importeOpcional })),
    imagen: archivoOpcionalSchema,
  })
  .refine(({ compania, emisor }) => compania !== '' || emisor !== '', {
    path: ['compania'],
    error: 'Elegí la compañía o escribí quién la emitió.',
  })
export type FacturaDelForm = z.input<typeof facturaFormSchema>
type FacturaLeida = z.output<typeof facturaFormSchema>

export interface VehiculoDeFactura {
  uuid: string
  rp: number | null
  dominio: string | null
}
export const vehiculoDeFactura = ({ uuid, rp, dominio }: VehiculoDeFactura, importe = '') => ({
  caso: uuid,
  nombre: [rp === null ? 'Sin RP' : `RP ${rp}`, dominio].filter(Boolean).join(' · '),
  importe,
})

/** Con una factura, sus datos; si es nueva, lo que ya se sabe del vehículo desde el que se carga. */
export const valoresDeFactura = (
  factura: Factura | null,
  desde: { compania: string; vehiculo: VehiculoDeFactura } | null,
): FacturaDelForm => ({
  compania: factura?.compania?.uuid ?? desde?.compania ?? '',
  emisor: factura?.compania === null ? (factura.emisor ?? '') : '',
  tipo_comprobante: factura?.tipo_comprobante ?? '',
  numero: factura?.numero ?? '',
  fecha: factura?.fecha ?? '',
  importe_total: importeEditable(factura?.importe_total),
  sin_detalle: factura?.sin_detalle ?? false,
  casos:
    factura === null
      ? desde === null
        ? []
        : [vehiculoDeFactura(desde.vehiculo)]
      : factura.vehiculos.map((v) => vehiculoDeFactura(v, importeEditable(v.importe))),
  imagen: undefined,
})

export const facturaPedida = ({
  compania,
  emisor,
  casos,
  ...datos
}: FacturaLeida): FacturaPedida => ({
  ...datos,
  compania: compania === '' ? null : compania,
  emisor: compania === '' ? emisor : null,
  casos: casos.map(({ caso, importe }) => ({ caso, importe: centavosDe(importe) })),
})
