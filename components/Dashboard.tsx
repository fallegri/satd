'use client'
import { useState } from 'react'
import { PredictResponse, FiltrosTabla } from '@/lib/types'
import MetricCards from './MetricCards'
import RiskChart from './RiskChart'
import ExecutiveSummary from './ExecutiveSummary'
import ResultsTable from './ResultsTable'
import ExportButtons from './ExportButtons'
import SaveSemesterModal from './SaveSemesterModal'

interface DashboardProps {
  data: PredictResponse
  exportAllowed: boolean
  saveAllowed: boolean
}

const DEFAULT_FILTROS: FiltrosTabla = {
  nivelRiesgo: 'todos',
  columnaOrden: 'probabilidad_abandono',
  direccionOrden: 'desc',
  pagina: 1,
  filasPorPagina: 50,
}

export default function Dashboard({ data, exportAllowed, saveAllowed }: DashboardProps) {
  const [filtros, setFiltros]         = useState<FiltrosTabla>(DEFAULT_FILTROS)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [savedLabel, setSavedLabel]   = useState<string | null>(null)

  function handleFiltrosChange(partial: Partial<FiltrosTabla>) {
    setFiltros((prev) => ({ ...prev, ...partial }))
  }

  function handleSaved(_id: string, label: string) {
    setSavedLabel(label)
    setShowSaveModal(false)
  }

  return (
    <div className="space-y-6">
      <MetricCards resumen={data.resumen} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RiskChart resumen={data.resumen} filtroActivo={filtros.nivelRiesgo} />
        <ExecutiveSummary resumen={data.resumen} />
      </div>

      {/* Acciones: guardar + exportar */}
      {(saveAllowed || exportAllowed) && (
        <div className="bg-white rounded-2xl shadow-sm p-4 flex flex-wrap items-center gap-3">
          {saveAllowed && !savedLabel && (
            <button
              onClick={() => setShowSaveModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              💾 Guardar semestre
            </button>
          )}
          {savedLabel && (
            <span className="text-sm text-green-700 font-medium flex items-center gap-1.5">
              ✅ Guardado como <strong>"{savedLabel}"</strong>
            </span>
          )}
          {exportAllowed && <ExportButtons data={data} />}
        </div>
      )}

      <ResultsTable
        resultados={data.resultados}
        filtros={filtros}
        onFiltrosChange={handleFiltrosChange}
      />

      {showSaveModal && (
        <SaveSemesterModal
          data={data}
          onSaved={handleSaved}
          onClose={() => setShowSaveModal(false)}
        />
      )}
    </div>
  )
}
