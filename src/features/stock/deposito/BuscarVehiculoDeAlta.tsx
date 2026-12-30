import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ValidationError } from '@/shared/api/apiErrors'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { fetchOpcionesDeAlta, type OpcionesDeAlta } from './depositoApi'

const RP = /^\d{1,9}$/

/** El vehículo del que salió la pieza, por su RP: trae las piezas del catálogo para ese vehículo. */
export function BuscarVehiculoDeAlta({
  onEncontrado,
}: {
  onEncontrado: (opciones: OpcionesDeAlta) => void
}) {
  const [texto, setTexto] = useState('')
  const [formato, setFormato] = useState<string | undefined>()
  const buscar = useMutation({
    mutationFn: async (rp: number) => (await fetchOpcionesDeAlta(rp)).data,
    onSuccess: onEncontrado,
  })
  const error = buscar.error
  const delRp =
    formato ?? (error instanceof ValidationError ? error.fieldErrors.rp?.[0] : undefined)
  return (
    <form
      className="dialog__form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const limpio = texto.trim()
        const valido = RP.test(limpio)
        setFormato(valido ? undefined : 'Tipeá el RP del vehículo, solo números.')
        if (valido) buscar.mutate(Number(limpio))
      }}
    >
      <TextField
        label="RP del vehículo"
        inputMode="numeric"
        value={texto}
        error={delRp}
        onChange={(event) => {
          setTexto(event.target.value)
        }}
      />
      {delRp === undefined ? <FormMessage message={error?.message} /> : null}
      <Button type="submit" disabled={buscar.isPending}>
        Buscar el vehículo
      </Button>
    </form>
  )
}
