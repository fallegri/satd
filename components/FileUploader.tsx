'use client'
import { useState, useRef } from 'react'
import { descargarTemplateCsv } from '@/lib/templateExport'

interface FileUploaderProps {
  onFileSubmit: (file: File) => Promise<void>
  isLoading: boolean
}

const MAX_SIZE = 40 * 1024 * 1024 // 40 MB

const COLUMNAS_REQUERIDAS = [
  { nombre: 'Ci Estudiante',  tipo: 'Texto',   ejemplo: '12345678',                desc: 'Cédula o carnet del alumno' },
  { nombre: 'Sigla Maestra',  tipo: 'Texto',   ejemplo: 'SIS-101',                 desc: 'Código de la materia' },
  { nombre: 'Carrera',        tipo: 'Texto',   ejemplo: 'Ingeniería de Sistemas',  desc: 'Nombre de la carrera' },
  { nombre: 'Cantidad S/R',   tipo: 'Número',  ejemplo: '3',                       desc: 'Clases sin razón / tardías' },
]

const COLUMNAS_OPCIONALES = [
  { nombre: 'Parcial1',              tipo: 'Número', ejemplo: '75',   desc: 'Nota del primer parcial (0–100)' },
  { nombre: 'Parcial2',              tipo: 'Número', ejemplo: '68',   desc: 'Nota del segundo parcial (0–100)' },
  { nombre: 'Nota Acumulada',        tipo: 'Número', ejemplo: '71.5', desc: 'Nota final acumulada' },
  { nombre: 'Porcentaje Asistencia', tipo: 'Número', ejemplo: '92',   desc: 'Porcentaje de asistencia (0–100)' },
]

export default function FileUploader({ onFileSubmit, isLoading }: FileUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError]               = useState<string | null>(null)
  const [showGuide, setShowGuide]       = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    if (!file.name.endsWith('.csv')) {
      setError('Solo se aceptan archivos con extensión .csv')
      setSelectedFile(null)
      return
    }
    if (file.size > MAX_SIZE) {
      setError('El archivo supera el límite de 40 MB')
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedFile) return
    await onFileSubmit(selectedFile)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">

      {/* Card principal de carga */}
      <div className="bg-white rounded-2xl shadow-md p-8">
        <div className="flex items-start justify-between mb-1">
          <h2 className="text-xl font-semibold text-gray-800">Cargar datos del semestre</h2>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="text-xs text-indigo-600 hover:underline font-medium flex items-center gap-1 ml-4 mt-1"
          >
            {showGuide ? '▲ Ocultar guía' : '▼ Ver formato requerido'}
          </button>
        </div>
        <p className="text-sm text-gray-500 mb-6">
          Sube el archivo CSV de la semana 8 para analizar el riesgo de deserción.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="csv-input" className="block text-sm font-medium text-gray-700 mb-2">
            Archivo CSV (máx. 40 MB)
          </label>
          <input
            id="csv-input"
            ref={inputRef}
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            disabled={isLoading}
            aria-describedby={error ? 'file-error' : undefined}
            className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 cursor-pointer"
          />
          {error && (
            <p id="file-error" role="alert" className="mt-2 text-sm text-red-600">{error}</p>
          )}
          {selectedFile && !error && (
            <p className="mt-2 text-sm text-green-600">
              ✓ {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </p>
          )}
          <button
            type="submit"
            disabled={!selectedFile || isLoading}
            aria-busy={isLoading}
            className="mt-6 w-full py-3 px-6 rounded-xl font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Procesando...
              </span>
            ) : 'Procesar'}
          </button>
        </form>

        {/* Botón de descarga de plantilla */}
        <div className="mt-5 pt-5 border-t border-gray-100 flex items-center justify-between">
          <p className="text-xs text-gray-400">
            ¿No sabes qué formato usar?
          </p>
          <button
            type="button"
            onClick={descargarTemplateCsv}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-200 text-indigo-700 text-sm font-medium hover:bg-indigo-50 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Descargar plantilla CSV
          </button>
        </div>
      </div>

      {/* Guía de formato (desplegable) */}
      {showGuide && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Formato del archivo CSV</h3>
            <span className="text-xs text-gray-400">Separador: punto y coma (;)</span>
          </div>

          {/* Columnas requeridas */}
          <div>
            <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-2">
              Columnas requeridas
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs" aria-label="Columnas requeridas">
                <thead>
                  <tr className="bg-red-50 text-gray-600">
                    <th className="px-3 py-2 text-left font-medium rounded-tl-lg">Columna</th>
                    <th className="px-3 py-2 text-left font-medium">Tipo</th>
                    <th className="px-3 py-2 text-left font-medium">Ejemplo</th>
                    <th className="px-3 py-2 text-left font-medium rounded-tr-lg">Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {COLUMNAS_REQUERIDAS.map((col) => (
                    <tr key={col.nombre} className="border-t border-gray-100">
                      <td className="px-3 py-2 font-mono font-semibold text-gray-800">{col.nombre}</td>
                      <td className="px-3 py-2 text-gray-500">{col.tipo}</td>
                      <td className="px-3 py-2 font-mono text-indigo-600">{col.ejemplo}</td>
                      <td className="px-3 py-2 text-gray-500">{col.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Columnas opcionales */}
          <div>
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide mb-2">
              Columnas opcionales — mejoran la predicción
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs" aria-label="Columnas opcionales">
                <thead>
                  <tr className="bg-indigo-50 text-gray-600">
                    <th className="px-3 py-2 text-left font-medium rounded-tl-lg">Columna</th>
                    <th className="px-3 py-2 text-left font-medium">Tipo</th>
                    <th className="px-3 py-2 text-left font-medium">Ejemplo</th>
                    <th className="px-3 py-2 text-left font-medium rounded-tr-lg">Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {COLUMNAS_OPCIONALES.map((col) => (
                    <tr key={col.nombre} className="border-t border-gray-100">
                      <td className="px-3 py-2 font-mono font-semibold text-gray-800">{col.nombre}</td>
                      <td className="px-3 py-2 text-gray-500">{col.tipo}</td>
                      <td className="px-3 py-2 font-mono text-indigo-600">{col.ejemplo}</td>
                      <td className="px-3 py-2 text-gray-500">{col.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Notas adicionales */}
          <div className="bg-amber-50 rounded-xl p-4 text-xs text-amber-800 space-y-1">
            <p className="font-semibold">Notas importantes</p>
            <ul className="space-y-1 list-disc list-inside text-amber-700">
              <li>Cada fila es <strong>una materia</strong> de un estudiante — un estudiante puede tener varias filas.</li>
              <li>El sistema acepta nombres de columnas con variaciones (mayúsculas, acentos, guiones).</li>
              <li>Los decimales pueden ir con coma (<code>71,5</code>) o punto (<code>71.5</code>).</li>
              <li>Las celdas vacías en Parcial1 o Parcial2 se cuentan como materia sin nota.</li>
              <li>El separador debe ser punto y coma <code>;</code> — Excel lo exporta así en español.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
