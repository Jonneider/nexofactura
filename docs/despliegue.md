# Despliegue

## Local

```bash
npm install
npm run db:seed
npm run dev
```

- API: <http://localhost:3001/api>
- Web: <http://localhost:5174>
- La web lee `web/.env.development` (`VITE_DEMO=0`, `VITE_API_URL=http://localhost:3001/api`).

### Variables del servidor

| Variable | Por defecto | Descripción |
| --- | --- | --- |
| `PORT` | `3001` | Puerto HTTP |
| `HOST` | `0.0.0.0` | Interfaz de escucha |
| `JWT_SECRET` | secreto de desarrollo | **Cámbialo en producción** |
| `DATABASE_FILE` | `data/nexofactura.db` | Ruta relativa a `server/` o absoluta |
| `CORS_ORIGIN` | `http://localhost:5174` | Origen(es) permitidos, separados por coma |

## Demo en GitHub Pages

El workflow `.github/workflows/deploy.yml` publica la web con el adaptador demo:

```yaml
- run: npm ci
- run: npm --workspace web run build
  env:
    VITE_BASE: /nexofactura/
    VITE_DEMO: '1'
- uses: actions/upload-pages-artifact@v3
  with:
    path: web/dist
```

Requisitos en el repositorio:

1. **Settings → Pages → Source:** GitHub Actions.
2. El nombre del repositorio debe coincidir con `VITE_BASE` (`/nexofactura/`). Si cambia, actualiza la variable.

`BrowserRouter` toma `import.meta.env.BASE_URL`, por lo que las rutas profundas funcionan bajo el subdirectorio.

## API en un host Node

La API necesita **Node 24+** y un volumen persistente para SQLite.

```bash
npm ci
npm --workspace server run build
DATABASE_FILE=/data/nexofactura.db \
JWT_SECRET="$(openssl rand -hex 32)" \
CORS_ORIGIN="https://tu-dominio.com" \
npm --workspace server run start
```

Pasos sugeridos:

1. Crea el servicio con el comando anterior.
2. Monta un disco en `/data` y define `DATABASE_FILE` dentro de él.
3. Ejecuta la semilla solo si quieres datos de ejemplo: `npm run db:seed`.
4. Configura el frontend con `VITE_API_URL=https://api.tu-dominio.com/api` y `VITE_DEMO=0`, y vuelve a compilar.

### Respaldos

Con WAL activo, copia los tres archivos o usa la API de respaldo de SQLite:

```bash
sqlite3 /data/nexofactura.db ".backup '/backups/nexofactura-$(date +%F).db'"
```

Programa el respaldo a diario y verifica la restauración al menos una vez por trimestre.

## Verificación posterior

```bash
curl https://api.tu-dominio.com/api/health
curl -X POST https://api.tu-dominio.com/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"admin@nexofactura.app","password":"demo1234"}'
```

Si la demo carga pero el panel queda vacío, revisa la consola del navegador: suele ser `CORS_ORIGIN` o una `VITE_API_URL` sin `/api`.
