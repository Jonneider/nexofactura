# ADR 0004 — Modo demo con adaptador local

- **Estado:** aceptado
- **Fecha:** noviembre de 2026
- **Contexto:** GitHub Pages solo sirve archivos estáticos y el proyecto necesita una demo pública sin backend.

## Decisión

Mantener una segunda implementación de la API (`web/src/lib/demo.ts`) sobre `localStorage`, seleccionada en build con `VITE_DEMO=1`. Expone las mismas operaciones que el cliente HTTP y aplica las mismas reglas de negocio.

## Consecuencias

**A favor**

- Demo navegable y editable sin servidor ni base de datos.
- Los E2E corren contra la demo, por lo que no necesitan API.
- El contrato de `api.ts` obliga a que ambos modos devuelvan los mismos tipos.

**En contra**

- Hay lógica duplicada (cálculo, numeración, transiciones) entre servidor y demo; ambas están cubiertas por pruebas.
- Los datos viven en el navegador: no hay multiusuario ni persistencia real.
- El PDF se resuelve con el diálogo de impresión.

## Mitigaciones

- Las fórmulas y etiquetas compartidas están en `lib/money.ts` y se prueban en Vitest.
- El modo se muestra en la interfaz con la etiqueta “Modo demo”.
- La demo se reinicia borrando `localStorage` (`api.resetDemo()`).
