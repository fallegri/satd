/**
 * Script de inicialización de la base de datos.
 *
 * Crea las tablas, una institución demo y el primer super_admin.
 *
 * Uso:
 *   node scripts/seed.js          (después de compilar)
 *   npx ts-node scripts/seed.ts   (directo, necesita ts-node)
 *
 * Variables de entorno requeridas:
 *   DATABASE_URL          — connection string de Neon
 *
 * Variables opcionales:
 *   SEED_ADMIN_EMAIL      — email del super admin (default: admin@sat-udi.app)
 *   SEED_ADMIN_PASSWORD   — contraseña del super admin (default: Admin1234!)
 */

// CommonJS-style imports para compatibilidad con ts-node sin ESM
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { neon } = require('@neondatabase/serverless') as typeof import('@neondatabase/serverless')
// eslint-disable-next-line @typescript-eslint/no-require-imports
const bcrypt = require('bcryptjs') as typeof import('bcryptjs')
import * as fs   from 'fs'
import * as path from 'path'

async function main() {
  const DATABASE_URL = process.env.DATABASE_URL
  if (!DATABASE_URL) {
    console.error('❌  Falta DATABASE_URL en las variables de entorno')
    process.exit(1)
  }

  const sql = neon(DATABASE_URL)

  // ── Crear tablas ──────────────────────────────────────────────────────
  console.log('⏳  Creando tablas...')

  const schemaPath = path.join(__dirname, 'schema.sql')
  const schema = fs.readFileSync(schemaPath, 'utf-8')

  const statements = schema
    .split(';')
    .map((s: string) => s.trim())
    .filter((s: string) => s.length > 0)

  for (const stmt of statements) {
    await sql(stmt)
  }
  console.log('✅  Tablas creadas')

  // ── Institución demo ──────────────────────────────────────────────────
  const instRows = await sql`
    INSERT INTO institutions (name, slug)
    VALUES ('Institución Demo', 'demo')
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id, name
  `
  const inst = instRows[0] as { id: string; name: string }
  console.log(`✅  Institución: "${inst.name}" (${inst.id})`)

  // ── Super admin ───────────────────────────────────────────────────────
  const adminEmail    = process.env.SEED_ADMIN_EMAIL    ?? 'admin@sat-udi.app'
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin1234!'
  const hash: string  = await bcrypt.hash(adminPassword, 12)

  await sql`
    INSERT INTO users (email, name, password_hash, role, status, institution_id)
    VALUES (
      ${adminEmail},
      'Super Administrador',
      ${hash},
      'super_admin',
      'active',
      ${inst.id}
    )
    ON CONFLICT (email) DO NOTHING
  `

  console.log(`✅  Super admin: ${adminEmail}`)
  console.log(`    Contraseña:  ${adminPassword}`)
  console.log('\n🚀  Seed completado. Cambia la contraseña antes de poner en producción.')
}

main().catch((e: unknown) => {
  console.error('❌  Error en el seed:', e)
  process.exit(1)
})
