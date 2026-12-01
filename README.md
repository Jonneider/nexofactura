# NexoFactura

Sistema de facturación full stack para equipos pequeños: clientes, catálogo de productos, facturas con numeración secuencial, PDF profesional y panel de métricas.

> Proyecto de portafolio de **Jonneider Almeida** — TSU en Análisis y Diseño de Sistemas.
> Demostración: <https://jonneider.github.io/nexofactura/>

[![CI](https://github.com/Jonneider/nexofactura/actions/workflows/ci.yml/badge.svg)](https://github.com/Jonneider/nexofactura/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-0d9488)](https://jonneider.github.io/nexofactura/)
[![License: MIT](https://img.shields.io/badge/license-MIT-0f172a.svg)](LICENSE)

![Panel de control de NexoFactura](docs/screenshots/02-dashboard.png)

## Qué resuelve

Una hoja de cálculo no lleva numeración fiscal, no controla estados ni genera PDFs consistentes. NexoFactura cubre el ciclo completo de una factura:

```text
borrador ──emitir──▶ emitida ──pagar──▶ pagada
   │                    │
   └──eliminar          └──anular──▶ anulada
```

- **Clientes** con datos fiscales (RIF/CI), contacto y dirección.
- **Productos y servicios** con SKU, unidad, precio en centavos e impuesto configurable (16 %, 8 % o exento).
- **Facturas** con líneas libres o tomadas del catálogo, subtotal, impuestos y total calculados en el servidor.
- **Numeración secuencial** `FAC-AAAA-0001` asignada al emitir, nunca al crear el borrador.
- **PDF** generado con `pdfkit` y descargable desde la API.
- **Panel** con facturado/cobrado del mes, cartera pendiente, gráfico de 6 meses y productos más facturados.
- **Trazabilidad**: fechas de creación, emisión, pago y anulación por factura.

## Stack

| Capa | Tecnología | Por qué |
| --- | --- | --- |
| API | Fastify 5 + TypeScript | Validación rápida, plugins oficiales de CORS y JWT |
| Base de datos | SQLite nativo (`node:sqlite`) | Cero dependencias nativas, sin ORM, SQL explícito |
| Validación | Zod 4 | Esquemas compartidos entre endpoints y formularios |
| Autenticación | JWT + `scrypt` | Sesiones sin estado y hash de contraseñas con sal |
| PDF | `pdfkit` | Documentos A4 con tablas y totales |
| Frontend | React 19 + Vite 8 | Componentes modernos, build rápido y *code splitting* |
| Datos del cliente | TanStack Query 5 | Caché, invalidación e invalidación por mutación |
| Formularios | React Hook Form + Zod | Validación tipada sin re-render por tecla |
| Estilos | Tailwind CSS 4 | Diseño responsive y consistente |
| Gráficos | Recharts | Panel de métricas accesible |
| Pruebas | Vitest + Playwright | Dominio, API con `app.inject()` y flujos E2E |

> **Requisito:** Node.js **24 o superior** (usa el módulo estable `node:sqlite`).

## Inicio rápido

```bash
git clone https://github.com/Jonneider/nexofactura.git
cd nexofactura
npm install
npm run db:seed      # 6 clientes, 8 productos y 24 facturas de ejemplo
npm run dev          # API en :3001 y web en :5174
```

Credenciales de demostración: **admin@nexofactura.app / demo1234**

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Levanta API y frontend en paralelo |
| `npm run dev:server` | Solo la API con recarga en caliente |
| `npm run dev:web` | Solo el frontend |
| `npm run build` | Compila servidor (tsc) y web (Vite) |
| `npm start` | Ejecuta la API compilada |
| `npm test` | Vitest en servidor y web |
| `npm run typecheck` | TypeScript estricto en ambos workspaces |
| `npm run e2e` | Playwright en escritorio y móvil |
| `npm run db:seed` | Recarga los datos de demostración |
| `npm run db:reset` | Elimina la base de datos local |

## Modo demostración

El frontend detecta `VITE_DEMO=1` (activo en producción) y usa un **adaptador local** con `localStorage` que reproduce la API: mismas reglas de numeración, estados y cálculos. Así la demo de GitHub Pages funciona sin backend.

- En desarrollo se conecta a la API real (`VITE_API_URL=http://localhost:3001/api`).
- El PDF en modo demo usa el diálogo de impresión del navegador; con API descarga el archivo generado por `pdfkit`.
- Para reiniciar la demo, borra los datos del sitio en el navegador (o llama a `api.resetDemo()` desde la consola).

![Factura emitida con trazabilidad](docs/screenshots/04-factura-detalle.png)

## Arquitectura

```text
┌──────────────────────────────┐        ┌──────────────────────────────┐
│  web/ (React 19 + Vite)      │  HTTP  │  server/ (Fastify 5)         │
│  · Rutas protegidas          │ ─────▶ │  · /api/auth      (JWT)      │
│  · TanStack Query            │        │  · /api/clients              │
│  · React Hook Form + Zod     │        │  · /api/products             │
│  · Recharts                  │        │  · /api/invoices             │
│  · Demo API (localStorage)   │        │  · /api/dashboard            │
└──────────────────────────────┘        │  · PDF con pdfkit            │
                                        └──────────────┬───────────────┘
                                                       │ SQL explícito
                                        ┌──────────────▼───────────────┐
                                        │  SQLite (node:sqlite), WAL   │
                                        └──────────────────────────────┘
```

- **Dominio puro** (`server/src/domain/invoice.ts`): cálculo de líneas, totales, numeración y transiciones de estado, probado sin HTTP.
- **Rutas delgadas**: validan con Zod, delegan el cálculo al dominio y traducen filas SQL a objetos de la API.
- **Errores uniformes**: `{ error, details? }` con códigos 400/401/404/409.
- **Migración y semilla** ejecutables por CLI (`db:seed`, `db:reset`).

Más detalle en [arquitectura](docs/arquitectura.md), [API](docs/api.md) y [modelo de datos](docs/modelo-de-datos.md).

## Pruebas

```text
server · 21 pruebas   dominio (12) + API con inyección (9)
web    ·  7 pruebas   cálculo de dinero, numeración y formato
e2e    ·  8 pruebas   4 flujos × escritorio y móvil
```

- Las pruebas de API usan una base SQLite `:memory:` y `app.inject()`, sin abrir puertos.
- Los E2E cubren login, alta de cliente, validación, y el ciclo borrador → emitida → pagada en Chromium y Pixel 7.
- El CI ejecuta `typecheck`, `test`, `build` y `e2e` en cada push.

## Estructura

```text
nexofactura/
├── server/
│   ├── src/
│   │   ├── db/            esquema, mapeadores, semilla y reset
│   │   ├── domain/        reglas de facturación (puro, testeable)
│   │   ├── lib/           errores, validación, password, PDF
│   │   ├── routes/        auth, clients, products, invoices, dashboard
│   │   ├── app.ts         composición de Fastify
│   │   └── index.ts       arranque del servidor
│   └── src/test/          pruebas de API
├── web/
│   ├── src/
│   │   ├── components/    Layout, UI, badges
│   │   ├── lib/           API, demo, dinero, fechas, tipos
│   │   ├── pages/         Login, Dashboard, Facturas, Clientes…
│   │   └── store/         autenticación y notificaciones
│   ├── e2e/               flujos Playwright
│   └── scripts/           capturas para documentación
├── docs/                  arquitectura, API, datos, ADRs, capturas
└── .github/workflows/     CI y despliegue de la demo
```

## Capturas

| Facturas | Nueva factura |
| --- | --- |
| ![Facturas](docs/screenshots/03-facturas.png) | ![Editor](docs/screenshots/05-factura-editor.png) |

| Clientes | Móvil |
| --- | --- |
| ![Clientes](docs/screenshots/06-clientes.png) | ![Móvil](docs/screenshots/08-dashboard-movil.png) |

## Despliegue

- **Demo web:** GitHub Pages publica `web/dist` con `VITE_BASE=/nexofactura/`.
- **API:** cualquier host con Node 24 (Render, Railway, Fly.io). Variables: `PORT`, `HOST`, `JWT_SECRET`, `DATABASE_FILE`, `CORS_ORIGIN`.
- La base SQLite vive en disco: usa un volumen persistente y respaldos periódicos.

Instrucciones en [despliegue](docs/despliegue.md).

## Decisiones de diseño

1. [SQLite nativo sin ORM](docs/adr/0001-sqlite-nativo.md)
2. [Dinero en centavos enteros](docs/adr/0002-dinero-en-centavos.md)
3. [Máquina de estados explícita](docs/adr/0003-maquina-de-estados.md)
4. [Modo demo con adaptador local](docs/adr/0004-modo-demo.md)

## Licencia

MIT © 2026 Jonneider Almeida
