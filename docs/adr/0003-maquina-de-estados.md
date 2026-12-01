# ADR 0003 — Máquina de estados explícita

- **Estado:** aceptado
- **Fecha:** noviembre de 2026
- **Contexto:** una factura no puede volver a borrador ni editarse después de emitida; el PDF y la numeración deben ser estables.

## Decisión

Modelar el ciclo de vida con una tabla de transiciones en el dominio:

```ts
draft  → issued
issued → paid | void
paid   → void
void   → (final)
```

Las rutas consultan `canTransition()` antes de escribir y responden `409` con un mensaje en español si la acción no aplica.

## Consecuencias

**A favor**

- Una única fuente de verdad, probada con Vitest sin HTTP.
- La UI puede esconder botones, pero el servidor siempre valida.
- Las fechas de cada hito (`issued_at`, `paid_at`, `voided_at`) quedan registradas.

**En contra**

- Añadir un estado (por ejemplo, “vencida”) requiere tocar dominio, UI y métricas.
- Las facturas anuladas conservan su número: es intencional por trazabilidad fiscal.

## Alternativas descartadas

- **Borrado físico al anular:** pierde historia y rompe la numeración.
- **Estado calculado por fechas:** mezcla vencimiento con ciclo de vida y complica las métricas.
