# API

Base: `http://localhost:3001/api` · Todas las respuestas son JSON salvo el PDF.

- Autenticación: `Authorization: Bearer <token>` en todas las rutas salvo `POST /auth/login`, `POST /auth/register` y `GET /health`.
- Importes: enteros en **centavos**. Impuestos: **puntos base** (`1600` = 16 %).
- Errores: `{ "error": "mensaje", "details": [{ "path": "campo", "message": "..." }] }`.

## Salud

### `GET /health`

```json
{ "status": "ok", "service": "nexofactura-api", "time": "2026-11-30T12:00:00.000Z" }
```

## Autenticación

### `POST /auth/register`

```json
{ "name": "Jonneider Almeida", "email": "admin@nexofactura.app", "password": "demo1234" }
```

`201` → `{ "token": "...", "user": { "id", "name", "email", "role", "createdAt" } }`

### `POST /auth/login`

```json
{ "email": "admin@nexofactura.app", "password": "demo1234" }
```

`200` → `{ "token", "user" }` · `401` si las credenciales no coinciden.

### `GET /auth/me`

Devuelve `{ "user": { ... } }` del token actual.

## Clientes

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/clients?q=texto` | Lista clientes activos; `q` busca nombre, correo o RIF |
| `POST` | `/clients` | Crea un cliente |
| `PATCH` | `/clients/:id` | Actualiza campos enviados |
| `DELETE` | `/clients/:id` | Archiva (no borra) si no tiene facturas |

```json
{
  "name": "Estudio Aurora C.A.",
  "taxId": "J-40112233-4",
  "email": "compras@estudioaurora.com",
  "phone": "+58 212 555 1201",
  "address": "Torre Delta, piso 6, Chacao",
  "city": "Caracas",
  "notes": "Pago a 15 días"
}
```

`DELETE` responde `409` si el cliente tiene facturas asociadas.

## Productos

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/products?q=texto` | Lista productos activos |
| `POST` | `/products` | Crea un producto |
| `PATCH` | `/products/:id` | Actualiza campos enviados |
| `DELETE` | `/products/:id` | Desactiva el producto |

```json
{
  "sku": "DIS-WEB",
  "name": "Diseño de sitio web",
  "description": "Diseño y maquetación responsive.",
  "unit": "proyecto",
  "unitPrice": 85000,
  "taxRate": 1600,
  "active": true
}
```

`409` si el SKU ya existe.

## Facturas

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/invoices?status=&q=&clientId=` | Lista con cliente y número de líneas |
| `GET` | `/invoices/:id` | Detalle con líneas |
| `POST` | `/invoices` | Crea un borrador |
| `PATCH` | `/invoices/:id` | Edita solo borradores |
| `POST` | `/invoices/:id/issue` | Asigna número y pasa a `issued` |
| `POST` | `/invoices/:id/pay` | `issued → paid` |
| `POST` | `/invoices/:id/void` | `issued|paid → void` |
| `DELETE` | `/invoices/:id` | Elimina solo borradores |
| `GET` | `/invoices/:id/pdf` | PDF A4 (`application/pdf`) |

### Crear borrador

```json
{
  "clientId": "cli-aurora",
  "issueDate": "2026-11-30",
  "dueDate": "2026-12-15",
  "currency": "USD",
  "notes": "Gracias por su confianza.",
  "items": [
    {
      "productId": "prd-web",
      "description": "Diseño de sitio web",
      "quantity": 1,
      "unitPrice": 85000,
      "taxRate": 1600
    },
    { "description": "Descuento", "quantity": 1, "unitPrice": 5000, "taxRate": 0 }
  ]
}
```

El servidor ignora los totales enviados por el cliente y calcula:

```text
subtotal  = Σ round(cantidad × precio)
impuesto  = Σ round(subtotal_línea × tasa / 10000)
total     = subtotal + impuesto
```

Respuesta:

```json
{
  "data": {
    "id": "6a0f…",
    "number": null,
    "status": "draft",
    "subtotal": 90000,
    "taxTotal": 13600,
    "total": 103600,
    "items": [{ "description": "Diseño de sitio web", "lineTotal": 98600 }]
  }
}
```

### Reglas de estado

| Desde | Acciones permitidas |
| --- | --- |
| `draft` | editar, eliminar, emitir |
| `issued` | pagar, anular |
| `paid` | anular |
| `void` | ninguna |

Una transición inválida responde `409` con un mensaje explicativo.

### PDF

`GET /invoices/:id/pdf` devuelve un documento A4 con emisor, cliente, tabla de líneas, totales y notas. En el navegador se descarga con `fetch` + `Blob` para poder enviar el token.

## Panel

### `GET /dashboard/summary`

```json
{
  "data": {
    "month": "2026-11",
    "billedThisMonth": 639180,
    "paidThisMonth": 605540,
    "outstanding": 320180,
    "outstandingCount": 5,
    "drafts": 1,
    "clients": 6,
    "products": 8,
    "monthly": [{ "month": "2026-06", "total": 2719120, "count": 4 }],
    "topProducts": [{ "description": "Diseño de sitio web", "total": 1380400, "quantity": 10 }],
    "recent": [
      {
        "id": "inv-024",
        "number": null,
        "status": "draft",
        "issueDate": "2026-11-24",
        "total": 13920,
        "currency": "USD",
        "clientName": "Fundación Semilla"
      }
    ]
  }
}
```

## Códigos de error

| Código | Cuándo |
| --- | --- |
| `400` | Datos inválidos (incluye `details` por campo) |
| `401` | Token ausente/expirado o credenciales incorrectas |
| `404` | Recurso inexistente |
| `409` | Conflicto: duplicado o transición no permitida |
| `500` | Error inesperado (se registra en el log) |
