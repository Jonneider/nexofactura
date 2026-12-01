# Arquitectura

NexoFactura es un monorepo de dos aplicaciones que comparten contratos tipados:

```text
web/  ──HTTP/JSON──▶  server/  ──SQL──▶  SQLite (WAL)
```

No hay ORM ni servidor de base de datos: el esquema vive en `server/src/db/database.ts` y las consultas son SQL explícito con parámetros. Esto mantiene el despliegue en un solo proceso y hace visible cada acceso a datos.

## Capas del servidor

| Capa | Ubicación | Responsabilidad |
| --- | --- | --- |
| Entrada | `src/index.ts` | Arranque, señales de apagado |
| Composición | `src/app.ts` | Fastify, CORS, JWT, manejador de errores, prefijos |
| Rutas | `src/routes/*.ts` | Validar entrada, orquestar dominio y persistencia |
| Dominio | `src/domain/invoice.ts` | Cálculo, numeración y transiciones (sin I/O) |
| Persistencia | `src/db/*` | Esquema, `transaction()`, mapeadores snake_case ↔ camelCase |
| Utilidades | `src/lib/*` | Errores HTTP, validación Zod, scrypt, PDF |

### Flujo de una petición

1. Fastify valida el cuerpo contra un esquema Zod (`parse()` lanza `HttpError` 400 con `details`).
2. El hook `authenticate` verifica el JWT en todas las rutas bajo `/api` salvo `/api/auth/*` y `/api/health`.
3. La ruta carga o escribe datos dentro de `transaction()` cuando hay más de una sentencia.
4. El dominio calcula importes y valida transiciones de estado.
5. La respuesta usa la forma `{ data }`; los errores usan `{ error, details? }`.

### Dinero

Todos los importes se guardan como **enteros en centavos** y los impuestos como **puntos base** (1600 = 16 %). El cálculo redondea por línea y luego suma, de modo que el total del PDF coincide con la suma de las líneas mostradas.

### Transacciones

`transaction(work)` abre `BEGIN IMMEDIATE`, ejecuta y confirma, o revierte ante cualquier excepción. Se usa al crear o editar facturas (cabecera + líneas) y al emitir (leer el último número y asignar el siguiente).

## Capas del frontend

| Capa | Ubicación | Responsabilidad |
| --- | --- | --- |
| Composición | `src/App.tsx` | Rutas protegidas, carga diferida por página |
| Transporte | `src/lib/api.ts` | Cliente HTTP, token, errores y selección demo/real |
| Demo | `src/lib/demo.ts` | API equivalente sobre `localStorage` |
| Estado remoto | TanStack Query | Caché por clave e invalidación tras mutaciones |
| Estado local | `AuthProvider`, `toast` | Sesión y notificaciones |
| Presentación | `src/pages`, `src/components` | Formularios, tablas, panel y diálogos |

### Estrategia de datos

- Claves de consulta estables: `['clients']`, `['products']`, `['invoices', status]`, `['invoice', id]`, `['dashboard']`.
- Tras crear, editar o cambiar el estado de una factura se invalidan las claves afectadas; el panel se recalcula solo.
- Las páginas se cargan con `React.lazy`, lo que separa Recharts del resto del *bundle*.

### Modo demostración

`api.ts` decide en tiempo de build con `VITE_DEMO`. En modo demo delega en `demoApi`, que replica:

- login/registro y sesión en `localStorage`;
- semilla determinista de 24 facturas;
- validaciones de unicidad y de transición de estados;
- numeración secuencial por año.

La UI es idéntica en ambos modos salvo el botón de PDF (impresión del navegador) y la etiqueta “Modo demo”.

## Seguridad

- Contraseñas con `scrypt` (sal aleatoria de 16 bytes, clave de 64 bytes) y comparación en tiempo constante.
- JWT firmado con `JWT_SECRET`; el token se envía en `Authorization: Bearer`.
- Validación de entrada en el servidor con Zod; el cliente valida de nuevo para dar feedback inmediato.
- CORS restringido por `CORS_ORIGIN` (lista separada por comas).
- Consultas siempre parametrizadas; sin concatenación de valores.
- Límite de cuerpo de 1 MB.

## Límites conocidos

- Un solo usuario administrador por instalación (no hay roles múltiples).
- La numeración es por año natural y por instalación; no implementa series fiscales múltiples.
- No hay envío de correo ni cobros en línea.
- SQLite exige un volumen persistente y no escala horizontalmente.

Estas decisiones están registradas en [`adr/`](adr/).
