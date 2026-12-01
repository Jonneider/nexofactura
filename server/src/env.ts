import 'dotenv/config'

function required(name: string, fallback: string): string {
  const value = process.env[name]
  return value && value.trim() ? value : fallback
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  host: required('HOST', '0.0.0.0'),
  jwtSecret: required('JWT_SECRET', 'nexofactura-dev-secret-change-in-production'),
  databaseFile: required('DATABASE_FILE', 'data/nexofactura.db'),
  corsOrigin: required('CORS_ORIGIN', 'http://localhost:5174'),
  nodeEnv: process.env.NODE_ENV ?? 'development',
}
