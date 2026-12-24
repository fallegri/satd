'use client'
import { exportarCsv } from '@/lib/csvExport'
import { exportarPdf } from '@/lib/pdfExport'
import { PredictResponse } from '@/lib/types'
import { useState } from 'react'

interface ExportButtonsProps {
  data: PredictResponse
}

/**
 * Botones de exportación.
 *
 * PDF generado en el cliente con jsPDF (sin servidor, sin WeasyPrint).
 * CSV exportado directamente desde el browser.
 */
export default function ExportButtons({ data }: ExportButtonsProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)

  function handleCsvExport() {
    exportarCsv(data.resultados)
  }

  async function handlePdfExport() {
    setIsExporting(true)
    setPdfError(null)
    try {
      await exportarPdf(data)
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Error al generar el PDF')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <button
        onClick={handleCsvExport}
        className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        aria-label="Exportar resultados en formato CSV"
      >
        📥 Exportar CSV
      </button>
      <button
        onClick={handlePdfExport}
        disabled={isExporting}
        aria-busy={isExporting}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
        aria-label="Exportar reporte en formato PDF"
      >
        {isExporting ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Generando PDF...
          </>
        ) : (
          '📄 Exportar PDF'
        )}
      </button>
      {pdfError && (
        <p role="alert" className="text-sm text-red-600 w-full">
          ⚠️ {pdfError}
        </p>
      )}
    </div>
  )
}
