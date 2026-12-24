import { getDb, listInstitutions } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { email, name, password, requestedRole, institutionId } = body

  if (!email || !name || !password || !requestedRole || !institutionId) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }

  if (!['admin', 'decano', 'coordinador'].includes(requestedRole)) {
    return NextResponse.json({ error: 'Rol no válido' }, { status: 400 })
  }

  const hash = await bcrypt.hash(password, 12)
  const sql = getDb()

  try {
    await sql`
      INSERT INTO registration_requests (email, name, password_hash, requested_role, institution_id)
      VALUES (${email}, ${name}, ${hash}, ${requestedRole}, ${institutionId})
    `
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (e: any) {
    if (e.message?.includes('unique')) {
      return NextResponse.json({ error: 'Ya existe una solicitud con ese email' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function GET() {
  const institutions = await listInstitutions()
  return NextResponse.json(institutions)
}
