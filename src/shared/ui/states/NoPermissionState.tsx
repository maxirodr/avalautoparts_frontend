import { ScreenState } from './ScreenState'

export function NoPermissionState() {
  return (
    <ScreenState
      title="No tenés permiso para ver esto"
      description="Si lo necesitás para tu trabajo, pedíselo a quien administra los permisos de tu área."
    />
  )
}
