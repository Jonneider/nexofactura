import { existsSync, rmSync } from 'node:fs'
import { databasePath } from './database.js'

const file = databasePath()
for (const suffix of ['', '-shm', '-wal']) {
  const target = `${file}${suffix}`
  if (existsSync(target)) {
    rmSync(target)
    console.log(`Eliminado ${target}`)
  }
}
console.log('Base de datos reiniciada. Ejecuta "npm run db:seed" para cargar la demostración.')
