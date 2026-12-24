import { auth } from '@/auth'
import { getDb } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { role } = session.user
  if (!['super_admin', 'admin'].includes(role)) {
    return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
  }

  const body = await req.json()
  const { userRole, status } = body
  const { id } = params

  // admin no puede cambiar a super_admin
  if (role === 'admin' && userRole === 'super_admin') {
    return NextResponse.json({ error: 'No permitido' }, { status: 403 })
  }

  const updates: string[] = []
  const values: unknown[] = []
  let idx = 1

  if (userRole) { updates.push(`role = $${idx++}`);   values.push(userRole) }
  if (status)   { updates.push(`status = $${idx++}`); values.push(status)   }

  if (updates.length === 0) {
    return NextResponse.json({ error: 'Nada que actualizar' }, { status: 400 })
  }

  values.push(id)
  const query = `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx} RETURNING id, email, name, role, status`
  const sql = getDb()

  try {
    const rows = await sql(query, values as unknown[])
    return NextResponse.json((rows as Record<string, any>[])[0])
  } catch {
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { role, id: currentUserId } = session.user
  if (!['super_admin', 'admin'].includes(role)) {
    return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
  }

  if (params.id === currentUserId) {
    return NextResponse.json({ error: 'No puedes eliminarte a ti mismo' }, { status: 400 })
  }

  const sql = getDb()
  await sql`DELETE FROM users WHERE id = ${params.id}`
  return NextResponse.json({ ok: true })
}
