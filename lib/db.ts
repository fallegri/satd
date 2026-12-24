import { neon } from '@neondatabase/serverless'

// Lazy singleton — initialised on first use, not at module load.
// This prevents Next.js build-time static collection from failing when
// DATABASE_URL is absent in the build environment.
let _db: ReturnType<typeof neon> | undefined

export function getDb() {
  if (!_db) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL no está definida')
    _db = neon(url)
  }
  return _db
}

// ── Tipos ──────────────────────────────────────────────────────────────────

export type UserRole   = 'super_admin' | 'admin' | 'decano' | 'coordinador'
export type UserStatus = 'pending' | 'active' | 'disabled'
export type RequestStatus = 'pending' | 'approved' | 'rejected'

export interface DbUser {
  id:              string
  email:           string
  name:            string
  password_hash:   string
  role:            UserRole
  status:          UserStatus
  institution_id:  string | null
  created_at:      string
}

export interface DbInstitution {
  id:         string
  name:       string
  slug:       string
  logo_url:   string | null
  active:     boolean
  created_at: string
}

export interface DbRegistrationRequest {
  id:             string
  email:          string
  name:           string
  password_hash:  string
  requested_role: UserRole
  institution_id: string
  status:         RequestStatus
  reviewed_by:    string | null
  created_at:     string
  // joins
  institution_name?: string
}

export interface DbSemester {
  id:             string
  institution_id: string
  uploaded_by:    string | null
  label:          string
  result_json:    unknown
  created_at:     string
  // joins
  uploader_name?: string
}

// ── Helpers ────────────────────────────────────────────────────────────────

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  const db = getDb()
  const rows = await db`SELECT * FROM users WHERE email = ${email} LIMIT 1`
  return ((rows as unknown as Record<string, any>[])[0] as DbUser) ?? null
}

export async function getUserById(id: string): Promise<DbUser | null> {
  const db = getDb()
  const rows = await db`SELECT * FROM users WHERE id = ${id} LIMIT 1`
  return ((rows as unknown as Record<string, any>[])[0] as DbUser) ?? null
}

export async function getInstitutionById(id: string): Promise<DbInstitution | null> {
  const db = getDb()
  const rows = await db`SELECT * FROM institutions WHERE id = ${id} LIMIT 1`
  return ((rows as unknown as Record<string, any>[])[0] as DbInstitution) ?? null
}

export async function listInstitutions(): Promise<DbInstitution[]> {
  const db = getDb()
  const rows = await db`SELECT * FROM institutions WHERE active = true ORDER BY name`
  return rows as unknown as DbInstitution[]
}

export async function listUsersByInstitution(institutionId: string): Promise<DbUser[]> {
  const db = getDb()
  const rows = await db`
    SELECT * FROM users
    WHERE institution_id = ${institutionId}
    ORDER BY created_at DESC
  `
  return rows as unknown as DbUser[]
}

export async function listAllUsers(): Promise<DbUser[]> {
  const db = getDb()
  const rows = await db`SELECT * FROM users ORDER BY created_at DESC`
  return rows as unknown as DbUser[]
}

export async function listPendingRequests(institutionId?: string): Promise<DbRegistrationRequest[]> {
  const db = getDb()
  if (institutionId) {
    const rows = await db`
      SELECT rr.*, i.name AS institution_name
      FROM registration_requests rr
      JOIN institutions i ON i.id = rr.institution_id
      WHERE rr.institution_id = ${institutionId} AND rr.status = 'pending'
      ORDER BY rr.created_at DESC
    `
    return rows as unknown as DbRegistrationRequest[]
  }
  const rows = await db`
    SELECT rr.*, i.name AS institution_name
    FROM registration_requests rr
    JOIN institutions i ON i.id = rr.institution_id
    WHERE rr.status = 'pending'
    ORDER BY rr.created_at DESC
  `
  return rows as unknown as DbRegistrationRequest[]
}

export async function listSemestersByInstitution(institutionId: string): Promise<DbSemester[]> {
  const db = getDb()
  const rows = await db`
    SELECT us.*, u.name AS uploader_name
    FROM uploaded_semesters us
    LEFT JOIN users u ON u.id = us.uploaded_by
    WHERE us.institution_id = ${institutionId}
    ORDER BY us.created_at DESC
  `
  return rows as unknown as DbSemester[]
}
