import { PredictResponse } from './types'

/**
 * URL base de la API Python (Flask en Render).
 * En producción: NEXT_PUBLIC_API_URL = https://satd.onrender.com
 * En desarrollo local: http://localhost:5000
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

/**
 * Envía el CSV directamente a la API Python y retorna la respuesta parseada.
 */
export async function predictFromCsv(file: File): Promise<PredictResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_URL}/api/predict`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    let message = `Error ${response.status}`
    try {
      const errorBody = await response.json()
      message = errorBody.error ?? message
    } catch { /* usar mensaje por defecto */ }
    const error = new Error(message) as Error & { code: number }
    error.code = response.status
    throw error
  }

  return response.json() as Promise<PredictResponse>
}

/**
 * Guarda un semestre analizado en la BD (pasa por Next.js, no por Render).
 */
export async function guardarSemestre(
  label: string,
  result_json: PredictResponse,
): Promise<{ id: string; label: string; created_at: string }> {
  const response = await fetch('/api/semesters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label, result_json }),
  })

  if (!response.ok) {
    let message = `Error ${response.status} al guardar`
    try {
      const errorBody = await response.json()
      message = errorBody.error ?? message
    } catch { /* usar mensaje por defecto */ }
    throw new Error(message)
  }

  return response.json()
}

/**
 * Lista los semestres guardados de la institución del usuario actual.
 */
export async function listarSemestres(): Promise<
  { id: string; label: string; created_at: string; result_json: PredictResponse; uploader_name: string | null }[]
> {
  const response = await fetch('/api/semesters')
  if (!response.ok) throw new Error('Error al cargar semestres')
  return response.json()
}
