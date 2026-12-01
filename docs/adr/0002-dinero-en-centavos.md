# ADR 0002 — Dinero en centavos enteros

- **Estado:** aceptado
- **Fecha:** noviembre de 2026
- **Contexto:** facturación con impuestos del 16 %, 8 % y exentos; los totales deben coincidir al centavo entre API, pantalla y PDF.

## Decisión

Guardar precios, subtotales, impuestos y totales como enteros en **centavos**. Guardar la tasa como **puntos base** (`1600` = 16 %). Redondear por línea con `Math.round` y sumar líneas ya redondeadas.

## Fórmula

```text
lineSubtotal = round(quantity × unitPrice)
lineTax      = round(lineSubtotal × taxRate / 10000)
lineTotal    = lineSubtotal + lineTax
```

## Consecuencias

**A favor**

- Sin errores de coma flotante (`0.1 + 0.2`).
- La suma de líneas mostradas es exactamente el total facturado.
- El formato de entrada acepta `1.250,50` y `1250.50` y se normaliza en el cliente.

**En contra**

- Toda la API habla en centavos; quien consuma debe dividir entre 100 para mostrar.
- Las cantidades siguen siendo `REAL` porque pueden ser fraccionarias (horas), pero el importe se redondea a centavos.

## Alternativas descartadas

- **`REAL`/`DOUBLE`:** acumula errores y produce descuadres de un centavo.
- **Librería decimal:** correcta pero innecesaria para aritmética de dos decimales.
