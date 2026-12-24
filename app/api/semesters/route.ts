import { auth } from '@/auth'
import { getDb, listSemestersByInstitution } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { institutionId } = session.user
  if (!institutionId) return NextResponse.json([], { status: 200 })

  const semesters = await listSemestersByInstitution(institutionId)
  return NextResponse.json(semesters)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { role, id: userId, institutionId } = session.user
  if (!['super_admin', 'admin', 'decano'].includes(role)) {
    return NextResponse.json({ error: 'Sin permiso para cargar semestres' }, { status: 403 })
  }

  const { label, result_json } = await req.json()
  if (!label || !result_json) {
    return NextResponse.json({ error: 'Faltan campos' }, { status: 400 })
  }

  const sql = getDb()
  const rows = await sql`
    INSERT INTO uploaded_semesters (institution_id, uploaded_by, label, result_json)
    VALUES (${institutionId}, ${userId}, ${label}, ${JSON.stringify(result_json)})
    RETURNING id, label, created_at
  `
  const row = (rows as Record<string, any>[])[0]
  return NextResponse.json(row, { status: 201 })
}
