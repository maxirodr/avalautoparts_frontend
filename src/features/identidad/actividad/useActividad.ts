import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchAcciones,
  fetchActividad,
  fetchPersonasDelRegistro,
  type FiltrosDeActividad,
} from './actividadApi'

export const useActividad = (filtros: FiltrosDeActividad, page: number) =>
  useQuery({
    queryKey: ['identidad', 'actividad', 'listado', filtros, page],
    queryFn: () => fetchActividad(filtros, page),
    placeholderData: keepPreviousData,
  })

export const useAcciones = () =>
  useQuery({
    queryKey: ['identidad', 'actividad', 'acciones'],
    queryFn: async () => (await fetchAcciones()).data,
  })

/** Todas las personas, también las que ya no tienen acceso: lo que hicieron sigue en el registro. */
export const usePersonasDelRegistro = () =>
  useQuery({
    queryKey: ['identidad', 'actividad', 'personas'],
    queryFn: async () => (await fetchPersonasDelRegistro()).data,
  })
