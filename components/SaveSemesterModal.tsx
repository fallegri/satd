'use client'
import { useState } from 'react'
import { guardarSemestre } from '@/lib/api'
import { PredictResponse } from '@/lib/types'

interface SaveSemesterModalProps {
  data: PredictResponse
  onSaved: (id: string, label: string) => void
  onClose: () => void
}

export default function SaveSemesterModal({ data, onSaved, onClose }: SaveSemesterModalProps) {
  const [label, setLabel]     = useState('')
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState<string | null>(null)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!label.trim()) return
    setSaving(true)
    setError(null)
    try {
      const saved = await guardarSemestre(label.trim(), data)
      onSaved(saved.id, saved.label)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    /* Overlay */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 id="modal-title" className="text-base font-semibold text-gray-900">
              Guardar semestre
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {data.resumen.total_alumnos} alumnos · {data.resumen.naranja + data.resumen.rojo} en riesgo
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors ml-4"
            aria-label="Cerrar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="semester-label" className="block text-sm font-medium text-gray-700 mb-1.5">
              Nombre del semestre
            </label>
            <input
              id="semester-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: Semestre 2026-I, Gestión Agosto 2026..."
              disabled={saving}
              maxLength={120}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-50"
              autoFocus
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">⚠️ {error}</p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !label.trim()}
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
