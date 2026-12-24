'use client'
import { useEffect, useState } from 'react'
import { listarSemestres } from '@/lib/api'
import { PredictResponse, FiltrosTabla } from '@/lib/types'
import Dashboard from '@/components/Dashboard'

interface Semester {
  id: string
  label: string
  created_at: string
  result_json: PredictResponse
  uploader_name: string | null
}

const DEFAULT_FILTROS: FiltrosTabla = {
  nivelRiesgo: 'todos',
  columnaOrden: 'probabilidad_abandono',
  direccionOrden: 'desc',
  pagina: 1,
  filasPorPagina: 50,
}

export default function HistoryPage() {
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [selected, setSelected]   = useState<Semester | null>(null)

  useEffect(() => {
    listarSemestres()
      .then((data) => setSemesters(data as Semester[]))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (selected) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSelected(null)}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            ← Volver al historial
          </button>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">{selected.label}</h1>
            <p className="text-xs text-gray-400">
              {new Date(selected.created_at).toLocaleDateString('es', {
                day: '2-digit', month: 'long', year: 'numeric',
              })}
              {selected.uploader_name ? ` · Subido por ${selected.uploader_name}` : ''}
            </p>
          </div>
        </div>
        <Dashboard
          data={selected.result_json}
          exportAllowed={true}
          saveAllowed={false}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Historial de semestres</h1>
        <p className="text-sm text-gray-500 mt-1">
          Análisis guardados por tu institución. Haz clic en uno para revisar sus resultados.
        </p>
      </div>

      {loading && (
        <div className="text-center py-16 text-gray-400">Cargando…</div>
      )}

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-700 text-sm">
          ⚠️ {error}
        </div>
      )}

      {!loading && !error && semesters.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">📂</div>
          <p className="font-medium">No hay semestres guardados aún</p>
          <p className="text-sm mt-1">
            Sube un CSV desde el Dashboard y guárdalo con un nombre.
          </p>
        </div>
      )}

      {!loading && semesters.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm" aria-label="Historial de semestres">
            <thead className="bg-gray-50 text-gray-600 text-left">
              <tr>
                <th className="px-6 py-3 font-medium">Semestre</th>
                <th className="px-4 py-3 font-medium text-center">Alumnos</th>
                <th className="px-4 py-3 font-medium text-center">En riesgo</th>
                <th className="px-4 py-3 font-medium">Subido por</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {semesters.map((s) => {
                const r = s.result_json?.resumen
                const enRiesgo = r ? r.naranja + r.rojo : '—'
                const pct = r && r.total_alumnos > 0
                  ? ((( r.naranja + r.rojo) / r.total_alumnos) * 100).toFixed(1) + '%'
                  : '—'
                return (
                  <tr key={s.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900">{s.label}</td>
                    <td className="px-4 py-4 text-center text-gray-600">{r?.total_alumnos ?? '—'}</td>
                    <td className="px-4 py-4 text-center">
                      <span className="font-semibold text-orange-600">{enRiesgo}</span>
                      {typeof enRiesgo === 'number' && (
                        <span className="text-gray-400 text-xs ml-1">({pct})</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-gray-500">{s.uploader_name ?? '—'}</td>
                    <td className="px-4 py-4 text-gray-500 text-xs">
                      {new Date(s.created_at).toLocaleDateString('es', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => setSelected(s)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        Ver análisis →
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
