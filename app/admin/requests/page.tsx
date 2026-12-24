'use client'
import { useEffect, useState } from 'react'
import { ROLE_LABELS } from '@/lib/permissions'

interface Request {
  id: string; name: string; email: string
  requested_role: string; institution_name?: string; created_at: string
}

export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>([])
  const [loading,  setLoading]  = useState(true)
  const [acting,   setActing]   = useState<string | null>(null)

  async function fetchRequests() {
    setLoading(true)
    const res = await fetch('/api/admin/requests')
    if (res.ok) setRequests(await res.json())
    setLoading(false)
  }

  useEffect(() => { fetchRequests() }, [])

  async function handleAction(requestId: string, action: 'approved' | 'rejected') {
    setActing(requestId)
    await fetch('/api/admin/requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, action }),
    })
    setActing(null)
    fetchRequests()
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900">Solicitudes de registro</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          {requests.length === 0 ? 'Sin solicitudes pendientes' : `${requests.length} solicitudes pendientes`}
        </p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-400">Cargando...</div>
      ) : requests.length === 0 ? (
        <div className="p-16 text-center">
          <div className="text-4xl mb-3" aria-hidden="true">✅</div>
          <p className="text-gray-500 text-sm">No hay solicitudes pendientes</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {requests.map((req) => (
            <div key={req.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
              <div className="space-y-1">
                <div className="font-medium text-gray-900">{req.name}</div>
                <div className="text-sm text-gray-500">{req.email}</div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-medium">
                    {ROLE_LABELS[req.requested_role] ?? req.requested_role}
                  </span>
                  {req.institution_name && (
                    <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
                      🏛️ {req.institution_name}
                    </span>
                  )}
                  <span className="text-xs text-gray-400">
                    {new Date(req.created_at).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleAction(req.id, 'rejected')}
                  disabled={acting === req.id}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-50 transition-colors"
                  aria-label={`Rechazar solicitud de ${req.name}`}
                >
                  Rechazar
                </button>
                <button
                  onClick={() => handleAction(req.id, 'approved')}
                  disabled={acting === req.id}
                  className="px-4 py-2 text-sm font-medium rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  aria-label={`Aprobar solicitud de ${req.name}`}
                >
                  {acting === req.id ? 'Procesando...' : 'Aprobar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
