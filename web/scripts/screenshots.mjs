/**
 * Genera las capturas de pantalla usadas en la documentación.
 * Uso: npm run preview -- --host 127.0.0.1 --port 5180  (en otra terminal)
 *      node scripts/screenshots.mjs
 */
import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5180'
const OUT = process.env.OUT_DIR ?? '../docs/screenshots'

await mkdir(OUT, { recursive: true })

const browser = await chromium.launch()

async function session(viewport, loginShot) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'es-VE' })
  const page = await context.newPage()
  await page.goto(`${BASE}/login`)
  if (loginShot) {
    await page.waitForTimeout(300)
    await page.screenshot({ path: loginShot })
  }
  await page.getByLabel('Correo').fill('admin@nexofactura.app')
  await page.getByLabel('Contraseña').fill('demo1234')
  return { context, page }
}

// ---------- Escritorio ----------
{
  const { context, page } = await session({ width: 1440, height: 900 }, `${OUT}/01-login.png`)

  await page.getByRole('button', { name: /entrar al panel/i }).click()
  await page.getByRole('heading', { name: 'Panel de control' }).waitFor()
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/02-dashboard.png` })

  await page.getByRole('navigation').getByRole('link', { name: 'Facturas', exact: true }).click()
  await page.getByRole('heading', { name: 'Facturas' }).waitFor()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/03-facturas.png` })

  const issued = page.locator('table tbody tr').filter({ hasText: /FAC-/ }).first()
  await issued.getByRole('link').first().click()
  await page.getByText('Trazabilidad').waitFor()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/04-factura-detalle.png` })

  await page.goto(`${BASE}/facturas/nueva`)
  await page.getByRole('heading', { name: 'Nueva factura' }).waitFor()
  await page.getByLabel('Descripción de la línea').fill('Desarrollo de API REST')
  await page.getByLabel('Cantidad').fill('24')
  await page.getByLabel('Precio unitario').fill('35.00')
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/05-factura-editor.png` })

  await page.getByRole('navigation').getByRole('link', { name: 'Clientes', exact: true }).click()
  await page.getByRole('heading', { name: 'Clientes' }).waitFor()
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${OUT}/06-clientes.png` })

  await page.getByRole('navigation').getByRole('link', { name: 'Productos', exact: true }).click()
  await page.getByRole('heading', { name: 'Productos y servicios' }).waitFor()
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${OUT}/07-productos.png` })

  await context.close()
}

// ---------- Móvil ----------
{
  const { context, page } = await session({ width: 390, height: 844 })
  await page.getByRole('button', { name: /entrar al panel/i }).click()
  await page.getByRole('heading', { name: 'Panel de control' }).waitFor()
  await page.waitForTimeout(1800)
  await page.screenshot({ path: `${OUT}/08-dashboard-movil.png` })
  await page.mouse.wheel(0, 760)
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/09-grafico-movil.png` })
  await context.close()
}

await browser.close()
console.log(`Capturas guardadas en ${OUT}`)
