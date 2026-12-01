import { expect, test, type Page } from '@playwright/test'

const DEMO_EMAIL = 'admin@nexofactura.app'
const DEMO_PASSWORD = 'demo1234'

async function login(page: Page) {
  await page.goto('/login')
  await page.getByRole('button', { name: /rellenar credenciales/i }).click()
  await page.getByRole('button', { name: /entrar al panel/i }).click()
  await expect(page.getByRole('heading', { name: 'Panel de control' })).toBeVisible()
}

/** Abre el menú lateral cuando está colapsado (pantallas pequeñas). */
async function goTo(page: Page, label: string) {
  const burger = page.getByRole('button', { name: 'Abrir menú' })
  if (await burger.isVisible()) await burger.click()
  await page.getByRole('navigation').getByRole('link', { name: label, exact: true }).click()
}

test.describe('NexoFactura · flujo principal', () => {
  test('inicia sesión en modo demostración y muestra indicadores', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByText('Demostración con datos ficticios')).toBeVisible()

    await page.getByLabel('Correo').fill(DEMO_EMAIL)
    await page.getByLabel('Contraseña').fill(DEMO_PASSWORD)
    await page.getByRole('button', { name: /entrar al panel/i }).click()

    await expect(page.getByRole('heading', { name: 'Panel de control' })).toBeVisible()
    await expect(page.getByText('Facturado este mes')).toBeVisible()
    await expect(page.getByText('Productos más facturados')).toBeVisible()
    await expect(page.getByRole('link', { name: /ver todas/i })).toBeVisible()
  })

  test('registra un cliente nuevo', async ({ page }) => {
    await login(page)
    await goTo(page, 'Clientes')
    await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible()

    await page.getByRole('button', { name: /nuevo cliente/i }).first().click()
    await page.getByLabel(/nombre o razón social/i).fill('Cliente de Prueba E2E')
    await page.getByLabel(/^correo$/i).fill('prueba@e2e.com')
    await page.getByLabel(/^ciudad$/i).fill('Guatire')
    await page.getByRole('button', { name: /registrar cliente/i }).click()

    await expect(page.getByText('Cliente de Prueba E2E')).toBeVisible()
    await expect(page.getByText('Cliente registrado.')).toBeVisible()
  })

  test('crea un borrador, lo emite y lo marca como pagado', async ({ page }) => {
    await login(page)
    await page.goto('/facturas/nueva')
    await expect(page.getByRole('heading', { name: 'Nueva factura' })).toBeVisible()

    await page.getByLabel('Descripción de la línea').fill('Servicio de prueba E2E')
    await page.getByLabel('Cantidad').fill('2')
    await page.getByLabel('Precio unitario').fill('150.00')

    await expect(page.getByText('USD 348,00').first()).toBeVisible()
    await page.getByRole('button', { name: /guardar borrador/i }).click()

    await expect(page.getByRole('heading', { name: /borrador de factura/i })).toBeVisible()
    await expect(page.getByText('Servicio de prueba E2E').first()).toBeVisible()

    await page.getByRole('button', { name: /^emitir$/i }).click()
    await page.getByRole('button', { name: /emitir factura/i }).click()
    await expect(page.getByText(/FAC-\d{4}-\d{4}/).first()).toBeVisible()
    await expect(page.getByText('Factura emitida con numeración secuencial.')).toBeVisible()

    await page.getByRole('button', { name: /marcar pagada/i }).click()
    await expect(page.getByText('Pagada').first()).toBeVisible()
  })

  test('valida el formulario de clientes', async ({ page }) => {
    await login(page)
    await page.goto('/clientes')
    await page.getByRole('button', { name: /nuevo cliente/i }).first().click()
    await page.getByRole('button', { name: /registrar cliente/i }).click()
    await expect(page.getByText('El nombre es obligatorio')).toBeVisible()
  })
})
