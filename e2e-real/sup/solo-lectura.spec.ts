import { SIN_PERMISO } from '../support/accesoDelRol'
import { enElMenu, entrar, expect, test } from '../support/test'

const DE_ESCRITURA =
  /^(Guardar|Dar de alta|Nombrar|Crear|Cambiar|Editar|Sacar|Devolver|Dividir|Sumar)/

// El rechazo del servidor a cada escritura lo prueba la puerta, celda por celda.
test(
  'quien es de solo lectura no tiene en ninguna pantalla un botón que cambie algo',
  { tag: '@H-SUP-25' },
  async ({ page }) => {
    await entrar(page, { usuario: 'solo-lectura', sucursal: 'Centro' })
    await expect(enElMenu(page, 'Inicio')).toBeVisible()
    const predioYStock = [
      'recepcion',
      'predio',
      'predio/zonas',
      'recepciones',
      'stock',
      'stock/piezas-sugeridas',
      'stock/depositos',
      'stock/movimientos',
      'stock/faltantes',
    ]
    for (const ruta of ['', ...SIN_PERMISO, ...predioYStock, 'autorizaciones']) {
      await page.goto(`./${ruta}`)
      const contenido = page.getByRole('main')
      await expect(contenido.getByRole('heading').first()).toBeVisible()
      await expect(contenido.getByText(/^Cargando/)).toHaveCount(0)
      await expect(contenido.getByRole('button', { name: DE_ESCRITURA })).toHaveCount(0)
      await expect(contenido.getByRole('checkbox', { disabled: false })).toHaveCount(0)
    }
  },
)
