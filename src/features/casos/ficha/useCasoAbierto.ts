import { useOutletContext } from 'react-router'
import type { FichaDelCaso } from '../api/fichaApi'

/** El caso de la ficha abierta, para sus solapas. */
export const useCasoAbierto = () => useOutletContext<FichaDelCaso>()
