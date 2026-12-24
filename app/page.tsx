'use client'
import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { AppState } from '@/lib/types'
import { predictFromCsv } from '@/lib/api'
import { canUpload, canExport } from '@/lib/permissions'
import FileUploader from '@/components/FileUploader'
import Dashboard from '@/components/Dashboard'

export default function HomePage() {
  const { data: session } = useSession()
  const [appState, setAppState] = useState<AppState>({ status: 'idle' })

  const role         = session?.user?.role ?? ''
  const uploadAllowed = canUpload(role)
  const exportAllowed = canExport(role)
  const saveAllowed   = canUpload(role) // mismos roles que upload

  async function handleFileSubmit(file: File) {
    setAppState({ status: 'loading' })
    try {
      const data = await predictFromCsv(file)
      setAppState({ status: 'success', data })
    } catch (err) {
      const error = err as Error & { code?: number }
      setAppState({
        status: 'error',
        message: error.message ?? 'Error al procesar el archivo',
        code: error.code,
      })
    }
  }

  return (
    <div className="space-y-8">
      {uploadAllowed && (
        <FileUploader
          onFileSubmit={handleFileSubmit}
          isLoading={appState.status === 'loading'}
        />
      )}

      {!uploadAllowed && appState.status === 'idle' && (
        <div className="max-w-xl mx-auto bg-indigo-50 border border-indigo-200 rounded-2xl p-6 text-center">
          <div className="text-3xl mb-2" aria-hidden="true">👁️</div>
          <p className="text-indigo-800 font-medium">Modo solo lectura</p>
          <p className="text-indigo-600 text-sm mt-1">
            Tu rol de coordinador te permite consultar los análisis cargados por tu institución.
          </p>
        </div>
      )}

      {appState.status === 'error' && (
        <div
          role="alert"
          className="max-w-xl mx-auto bg-red-50 border border-red-200 rounded-2xl p-6 text-center"
        >
          <p className="text-red-700 font-medium mb-1">
            {appState.code === 503 ? '⚙️ El modelo no está disponible'
              : appState.code === 413 ? '📁 El archivo es demasiado grande'
              : appState.code === 422 ? '📋 El archivo no tiene el formato esperado'
              : '❌ Error al procesar el archivo'}
          </p>
          <p className="text-red-500 text-sm">{appState.message}</p>
          <button
            onClick={() => setAppState({ status: 'idle' })}
            className="mt-4 text-sm text-indigo-600 hover:underline"
          >
            Intentar con otro archivo
          </button>
        </div>
      )}

      {appState.status === 'success' && (
        <Dashboard
          data={appState.data}
          exportAllowed={exportAllowed}
          saveAllowed={saveAllowed}
        />
      )}
    </div>
  )
}
