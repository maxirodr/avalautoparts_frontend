import { enlaceDelCorreo } from '../support/correo'
import { abrirFicha, darDeAlta } from '../support/personas'
import { ROLES } from '../support/roles'
import { cerrarSesion, contrasenaE2e, enElMenu, entrar, expect, test } from '../support/test'

const SISTEMA = 'Sistema de Prueba · Centro'

test(
  'da de alta a una persona, que elige su contraseña con el enlace del correo y entra',
  { tag: '@H-SIS-02' },
  async ({ page, browser }) => {
    await entrar(page, ROLES.sis)
    await expect(page.getByRole('button', { name: SISTEMA })).toBeVisible()
    await darDeAlta(page, {
      nombre: 'Persona Nueva',
      usuario: 'persona.nueva',
      roles: ['Vendedor', 'Buscador'],
      sucursales: ['Ruta'],
    })

    const enlace = await enlaceDelCorreo('persona.nueva@e2e.test')
    const suNavegador = await browser.newContext()
    const suya = await suNavegador.newPage()
    await suya.goto(enlace)
    await suya.getByLabel('Contraseña nueva', { exact: true }).fill(`${contrasenaE2e()}-nueva`)
    await suya.getByLabel('Repetí la contraseña nueva').fill(`${contrasenaE2e()}-nueva`)
    await suya.getByRole('button', { name: 'Guardar la contraseña' }).click()
    await suya.getByRole('link', { name: 'Entrar' }).click()
    await entrar(suya, {
      usuario: 'persona.nueva',
      sucursal: 'Ruta',
      contrasena: `${contrasenaE2e()}-nueva`,
    })
    await expect(suya.getByRole('button', { name: 'Persona Nueva · Ruta' })).toBeVisible()
    await suNavegador.close()

    await page.getByLabel('Buscar por nombre, usuario o correo').fill('persona.nueva')
    const renglon = page.getByRole('row', { name: /Persona Nueva/ })
    await expect(renglon).toContainText('Vendedor')
    await expect(renglon).toContainText('Buscador')
    await expect(renglon).toContainText('Ruta')
  },
)

test('un usuario repetido se rechaza con el mensaje del servidor', async ({ page }) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Usuarios').click()
  await page.getByRole('button', { name: 'Dar de alta una persona' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Nombre').fill('Repetida')
  await ventana.getByLabel('Usuario').fill('vendedor')
  await ventana.getByLabel('Correo').fill('repetida@e2e.test')
  await ventana.getByRole('button', { name: 'Dar de alta' }).click()

  await expect(ventana.getByLabel('Usuario')).toHaveAttribute('aria-invalid', 'true')
  await expect(ventana).toBeVisible()
})

test(
  'un rol sumado con un clic rige en el momento; sacarlo, también',
  { tag: '@H-SIS-02' },
  async ({ page, browser }) => {
    await entrar(page, ROLES.sis)
    await expect(page.getByRole('button', { name: SISTEMA })).toBeVisible()
    const otroNavegador = await browser.newContext()
    const multirol = await otroNavegador.newPage()
    await entrar(multirol, { usuario: 'multirol', sucursal: 'Parque Industrial' })
    await expect(enElMenu(multirol, 'Inicio')).toBeVisible()
    await expect(enElMenu(multirol, 'Usuarios')).toHaveCount(0)

    await abrirFicha(page, 'Multirol de Prueba')
    const administrador = page.getByRole('checkbox', { name: 'Administrador', exact: true })
    await administrador.click()
    await expect(administrador).toBeChecked()
    await expect(administrador).toBeEnabled()
    await multirol.reload()
    await expect(enElMenu(multirol, 'Usuarios')).toBeVisible()

    await administrador.click()
    await expect(administrador).not.toBeChecked()
    await expect(administrador).toBeEnabled()
    await multirol.reload()
    await expect(enElMenu(multirol, 'Inicio')).toBeVisible()
    await expect(enElMenu(multirol, 'Usuarios')).toHaveCount(0)
    await otroNavegador.close()
  },
)

test(
  'un acceso puntual se suma con su motivo y se deshace',
  { tag: '@H-SIS-04' },
  async ({ page, browser }) => {
    await entrar(page, ROLES.sis)
    await expect(page.getByRole('button', { name: SISTEMA })).toBeVisible()
    // Facturación no ve el panel de permisos por su rol: solo lectura sí lo mira (E1-IDE-09).
    await abrirFicha(page, 'Facturación de Prueba')
    await page.getByRole('button', { name: 'Sumar o quitar un acceso' }).click()
    const ventana = page.getByRole('dialog')
    const acceso = 'Crear roles y tildar qué ve y qué hace cada uno'
    await ventana.getByLabel('Acceso', { exact: true }).selectOption({ label: acceso })
    await ventana.getByLabel('Motivo').fill('Cubre al administrador esta semana')
    await ventana.getByRole('button', { name: 'Guardar el acceso' }).click()
    await expect(
      page.getByText(/Cubre al administrador esta semana · lo hizo Sistema/),
    ).toBeVisible()

    const otroNavegador = await browser.newContext()
    const conAcceso = await otroNavegador.newPage()
    await entrar(conAcceso, ROLES.fac)
    await expect(enElMenu(conAcceso, 'Permisos')).toBeVisible()

    await page.getByRole('button', { name: `Deshacer: ${acceso}` }).click()
    await expect(page.getByText('No tiene accesos puntuales')).toBeVisible()
    await conAcceso.reload()
    await expect(enElMenu(conAcceso, 'Inicio')).toBeVisible()
    await expect(enElMenu(conAcceso, 'Permisos')).toHaveCount(0)
    await otroNavegador.close()
  },
)

test('sacar el acceso le cierra la sesión y no la deja entrar; devolverlo, sí', async ({
  page,
  browser,
}) => {
  await entrar(page, ROLES.sis)
  await expect(page.getByRole('button', { name: SISTEMA })).toBeVisible()
  const otroNavegador = await browser.newContext()
  const suya = await otroNavegador.newPage()
  const credenciales = { usuario: 'otra-sucursal', sucursal: 'Ruta' }
  await entrar(suya, credenciales)
  await expect(suya.getByRole('button', { name: 'Otra Sucursal de Prueba · Ruta' })).toBeVisible()

  await abrirFicha(page, 'Otra Sucursal de Prueba')
  await page.getByRole('button', { name: 'Sacar el acceso' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sacar el acceso' }).click()
  await expect(page.getByText('Sin acceso', { exact: true })).toBeVisible()

  await suya.reload()
  await expect(suya.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  await entrar(suya, credenciales)
  await expect(suya.getByText('El usuario o la contraseña no son correctos.')).toBeVisible()
  await expect(suya).toHaveURL(/\/entrar$/)

  await page.getByRole('button', { name: 'Devolver el acceso' }).click()
  await expect(page.getByRole('button', { name: 'Sacar el acceso' })).toBeVisible()
  await entrar(suya, credenciales)
  await expect(suya.getByRole('button', { name: 'Otra Sucursal de Prueba · Ruta' })).toBeVisible()
  await otroNavegador.close()
  await cerrarSesion(page, SISTEMA)
})
