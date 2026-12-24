import { auth } from '@/auth'
import { getDb, listPendingRequests } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { role, institutionId } = session.user
  if (!['super_admin', 'admin'].includes(role)) {
    return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
  }

  const requests = role === 'super_admin'
    ? await listPendingRequests()
    : await listPendingRequests(institutionId!)

  return NextResponse.json(requests)
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { role, id: reviewerId } = session.user
  if (!['super_admin', 'admin'].includes(role)) {
    return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
  }

  const { requestId, action } = await req.json()
  if (!requestId || !['approved', 'rejected'].includes(action)) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 })
  }

  const sql = getDb()

  const rows = await sql`
    SELECT * FROM registration_requests WHERE id = ${requestId} AND status = 'pending'
  `
  const request = (rows as Record<string, any>[])[0]
  if (!request) {
    return NextResponse.json({ error: 'Solicitud no encontrada' }, { status: 404 })
  }

  if (action === 'approved') {
    await sql`
      INSERT INTO users (email, name, password_hash, role, status, institution_id)
      VALUES (
        ${request.email}, ${request.name}, ${request.password_hash},
        ${request.requested_role}, 'active', ${request.institution_id}
      )
    `
  }

  await sql`
    UPDATE registration_requests
    SET status = ${action}, reviewed_by = ${reviewerId}
    WHERE id = ${requestId}
  `

  return NextResponse.json({ ok: true })
}
