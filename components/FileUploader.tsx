'use client'
import { useState, useRef } from 'react'

interface FileUploaderProps {
  onFileSubmit: (file: File) => Promise<void>
  isLoading: boolean
}

const MAX_SIZE = 40 * 1024 * 1024 // 40 MB

export default function FileUploader({ onFileSubmit, isLoading }: FileUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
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
    <div className="bg-white rounded-2xl shadow-md p-8 max-w-xl mx-auto">
      <h2 className="text-xl font-semibold text-gray-800 mb-2">Cargar datos del semestre</h2>
      <p className="text-sm text-gray-500 mb-6">
        Sube el archivo CSV de la semana 8 para analizar el riesgo de deserción.
      </p>
      <form onSubmit={handleSubmit} noValidate>
        <label
          htmlFor="csv-input"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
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
          <p id="file-error" role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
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
          ) : (
            'Procesar'
          )}
        </button>
      </form>
    </div>
  )
}
