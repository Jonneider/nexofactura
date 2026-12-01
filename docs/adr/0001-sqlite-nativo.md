# ADR 0001 — SQLite nativo sin ORM

- **Estado:** aceptado
- **Fecha:** noviembre de 2026
- **Contexto:** proyecto de portafolio desplegable en un solo proceso, con datos relacionales simples y entorno Windows sin Docker.

## Decisión

Usar `node:sqlite` (estable desde Node 24) con SQL explícito y mapeadores manuales, sin ORM ni dependencias nativas.

## Consecuencias

**A favor**

- Instalación sin compiladores ni binarios por plataforma; `npm install` funciona igual en Windows, Linux y CI.
- El esquema y las consultas son visibles; no hay SQL generado que revisar.
- Las migraciones iniciales son `CREATE TABLE IF NOT EXISTS` y el modo WAL es una línea.

**En contra**

- El SQL se escribe a mano: hay que mantener índices y consultas.
- `node:sqlite` exige Node 24+, lo que descarta entornos antiguos.
- No hay *query builder*; los filtros dinámicos se construyen con cuidado (siempre parametrizados).

## Alternativas descartadas

- **Prisma / Drizzle:** añaden generación y binarios; para cinco tablas el coste supera el beneficio.
- **better-sqlite3:** módulo nativo, requiere toolchain de compilación.
- **PostgreSQL:** exige un servidor y complica la demo local.
