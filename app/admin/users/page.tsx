'use client'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { ROLE_LABELS, ROLE_COLORS } from '@/lib/permissions'

interface User {
  id: string; email: string; name: string
  role: string; status: string; created_at: string
}

const STATUS_COLORS: Record<string, string> = {
  active:   'bg-green-100 text-green-800',
  pending:  'bg-yellow-100 text-yellow-800',
  disabled: 'bg-gray-100 text-gray-500',
}
const STATUS_LABELS: Record<string, string> = {
  active: 'Activo', pending: 'Pendiente', disabled: 'Deshabilitado',
}
const STATUS_ICONS: Record<string, string> = {
  active: '●', pending: '◐', disabled: '○',
}

export default function UsersPage() {
  const { data: session } = useSession()
  const [users,   setUsers]   = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  async function fetchUsers() {
    setLoading(true)
    const res = await fetch('/api/admin/users')
    if (res.ok) setUsers(await res.json())
    else setError('Error al cargar usuarios')
    setLoading(false)
  }

  useEffect(() => { fetchUsers() }, [])

  async function handleStatusChange(id: string, status: string) {
    await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    fetchUsers()
  }

  async function handleRoleChange(id: string, userRole: string) {
    await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userRole }),
    })
    fetchUsers()
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar a ${name}? Esta acción no se puede deshacer.`)) return
    await fetch(`/api/admin/users/${id}`, { method: 'DELETE' })
    fetchUsers()
  }

  const availableRoles = session?.user?.role === 'super_admin'
    ? ['super_admin', 'admin', 'decano', 'coordinador']
    : ['admin', 'decano', 'coordinador']

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Usuarios</h2>
          <p className="text-sm text-gray-500 mt-0.5">{users.length} usuarios registrados</p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-400">Cargando...</div>
      ) : error ? (
        <div className="p-12 text-center text-red-500">{error}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" aria-label="Tabla de usuarios">
            <thead className="bg-gray-50 text-gray-600 text-left">
              <tr>
                <th className="px-6 py-3 font-medium">Usuario</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Registro</th>
                <th className="px-4 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{user.name}</div>
                    <div className="text-gray-500 text-xs mt-0.5">{user.email}</div>
                  </td>
                  <td className="px-4 py-4">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      disabled={user.id === session?.user?.id}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full border-0 cursor-pointer focus:ring-2 focus:ring-indigo-400 ${ROLE_COLORS[user.role] ?? 'bg-gray-100 text-gray-600'} disabled:opacity-60 disabled:cursor-default`}
                      aria-label={`Rol de ${user.name}`}
                    >
                      {availableRoles.map((r) => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[user.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      <span aria-hidden="true">{STATUS_ICONS[user.status]}</span>
                      {STATUS_LABELS[user.status] ?? user.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-gray-500 text-xs">
                    {new Date(user.created_at).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2 justify-end">
                      {user.status === 'active' ? (
                        <button onClick={() => handleStatusChange(user.id, 'disabled')}
                          disabled={user.id === session?.user?.id}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-default transition-colors"
                          aria-label={`Deshabilitar a ${user.name}`}>
                          Deshabilitar
                        </button>
                      ) : (
                        <button onClick={() => handleStatusChange(user.id, 'active')}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-green-200 text-green-700 hover:bg-green-50 transition-colors"
                          aria-label={`Habilitar a ${user.name}`}>
                          Habilitar
                        </button>
                      )}
                      <button onClick={() => handleDelete(user.id, user.name)}
                        disabled={user.id === session?.user?.id}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-default transition-colors"
                        aria-label={`Eliminar a ${user.name}`}>
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
