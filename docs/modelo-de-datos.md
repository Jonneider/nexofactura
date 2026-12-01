# Modelo de datos

Cinco tablas, claves foráneas activas y borrado lógico donde la historia importa.

```mermaid
erDiagram
    users {
        TEXT id PK
        TEXT name
        TEXT email UK
        TEXT password_hash
        TEXT role
        TEXT created_at
    }

    clients {
        TEXT id PK
        TEXT name
        TEXT tax_id
        TEXT email
        TEXT phone
        TEXT address
        TEXT city
        TEXT notes
        INTEGER archived
        TEXT created_at
        TEXT updated_at
    }

    products {
        TEXT id PK
        TEXT sku UK
        TEXT name
        TEXT description
        TEXT unit
        INTEGER unit_price
        INTEGER tax_rate
        INTEGER active
        TEXT created_at
        TEXT updated_at
    }

    invoices {
        TEXT id PK
        TEXT number UK
        TEXT client_id FK
        TEXT status
        TEXT issue_date
        TEXT due_date
        TEXT currency
        TEXT notes
        INTEGER subtotal
        INTEGER tax_total
        INTEGER total
        TEXT created_at
        TEXT updated_at
        TEXT issued_at
        TEXT paid_at
        TEXT voided_at
    }

    invoice_items {
        TEXT id PK
        TEXT invoice_id FK
        TEXT product_id FK
        TEXT description
        REAL quantity
        INTEGER unit_price
        INTEGER tax_rate
        INTEGER line_subtotal
        INTEGER line_tax
        INTEGER line_total
        INTEGER position
    }

    clients ||--o{ invoices : "emite"
    invoices ||--|{ invoice_items : "contiene"
    products |o--o{ invoice_items : "referencia"
```

## Convenciones

- **Dinero:** enteros en centavos (`85000` = `850,00`). Nunca `REAL` para importes.
- **Impuesto:** puntos base (`1600` = 16 %, `800` = 8 %, `0` = exento).
- **Fechas de negocio:** `TEXT` en formato `AAAA-MM-DD`.
- **Marcas de tiempo:** `TEXT` ISO 8601 en UTC.
- **Identificadores:** UUID v4 generados en el servidor (la semilla usa ids legibles como `cli-aurora`).
- **Booleanos:** `INTEGER` 0/1 (`archived`, `active`).
- **Nombres:** `snake_case` en SQL y `camelCase` en la API; la traducción vive en `db/mappers.ts`.

## Reglas de integridad

| Regla | Dónde se aplica |
| --- | --- |
| `email` y `sku` únicos | Restricción `UNIQUE` + validación previa con mensaje claro |
| `number` único y nulo en borradores | `UNIQUE` permite varios `NULL` |
| Líneas eliminadas con su factura | `ON DELETE CASCADE` |
| No borrar clientes/productos con historia | Borrado lógico (`archived`, `active`) |
| No editar facturas emitidas | Regla de dominio, respaldada por `status` |
| Fechas de ciclo de vida inmutables | `issued_at`, `paid_at`, `voided_at` se escriben una vez |

## Numeración

- Formato `FAC-<año de emisión>-<secuencia de 4 dígitos>`.
- La secuencia se reinicia cada año y se calcula con el mayor número existente de ese año.
- La asignación ocurre al **emitir**, dentro de una transacción, para evitar huecos si el borrador se descarta.

```text
FAC-2025-0042
FAC-2026-0001
```

## Índices

| Índice | Uso |
| --- | --- |
| `idx_invoices_client` | Facturas por cliente |
| `idx_invoices_status` | Filtros y métricas por estado |
| `idx_invoices_issue_date` | Orden cronológico y series mensuales |
| `idx_items_invoice` | Carga de líneas del detalle |

## Semilla

`npm run db:seed` crea:

- 1 usuario administrador (`admin@nexofactura.app` / `demo1234`);
- 6 clientes en distintas ciudades;
- 8 productos y servicios con impuestos variados;
- 24 facturas distribuidas en 6 meses, con mezcla de borradores, emitidas, pagadas y anuladas.

La base se crea en `server/data/nexofactura.db` (ignorada por Git).
