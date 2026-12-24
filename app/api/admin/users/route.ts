import { auth } from '@/auth'
import { getDb, listAllUsers, listUsersByInstitution } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { role, institutionId } = session.user
  if (!['super_admin', 'admin'].includes(role)) {
    return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
  }

  const users = role === 'super_admin'
    ? await listAllUsers()
    : await listUsersByInstitution(institutionId!)

  return NextResponse.json(users)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { role, institutionId } = session.user
  if (!['super_admin', 'admin'].includes(role)) {
    return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
  }

  const body = await req.json()
  const { email, name, password, userRole, userInstitutionId } = body

  if (!email || !name || !password || !userRole) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }

  const targetInstitutionId = role === 'super_admin' ? userInstitutionId : institutionId
  const hash = await bcrypt.hash(password, 12)
  const sql = getDb()

  try {
    const rows = await sql`
      INSERT INTO users (email, name, password_hash, role, status, institution_id)
      VALUES (${email}, ${name}, ${hash}, ${userRole}, 'active', ${targetInstitutionId})
      RETURNING id, email, name, role, status, institution_id, created_at
    `
    const user = (rows as Record<string, any>[])[0]
    return NextResponse.json(user, { status: 201 })
  } catch (e: any) {
    if (e.message?.includes('unique')) {
      return NextResponse.json({ error: 'El email ya está registrado' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
