import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { ImprimirButton } from '@/shared/print/ImprimirButton'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { CaratulaDelLegajo } from '../impresiones/CaratulaDelLegajo'
import { DocumentosTabla } from './DocumentosTabla'
import { FotosDelVehiculo } from './FotosDelVehiculo'
import { SubirDocumentoDialog } from './SubirDocumentoDialog'
import { useCasoAbierto } from './useCasoAbierto'

/** Documentos y fotos del vehículo: cada uno con quién lo subió y cuándo, y cuáles faltan. */
export function DocumentosTab() {
  const caso = useCasoAbierto()
  const sube = useCan('casos.documentos')
  const [subiendo, setSubiendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  return (
    <div className="screen__main">
      <FormMessage tone="success" message={aviso} />
      <div className="screen__actions">
        {sube ? (
          <Button
            className="button--primary"
            onClick={() => {
              setAviso(null)
              setSubiendo(true)
            }}
          >
            Subir un documento
          </Button>
        ) : null}
        {caso.rp === null ? null : (
          <ImprimirButton
            label="Imprimir la carátula del legajo"
            hoja={<CaratulaDelLegajo caso={caso} />}
          />
        )}
      </div>
      <DocumentosTabla caso={caso} />
      <FotosDelVehiculo caso={caso} />
      {subiendo ? (
        <SubirDocumentoDialog
          caso={caso}
          onClose={() => {
            setSubiendo(false)
          }}
          onDone={(mensaje) => {
            setSubiendo(false)
            setAviso(mensaje)
          }}
        />
      ) : null}
    </div>
  )
}
