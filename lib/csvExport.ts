import { PerfilEstudiante } from './types'

/**
 * Bug 5 corregido: columnas reales (promedio_parcial1, etc.) en lugar
 * de los inexistentes promedio_nota / promedio_asistencia / materias_reprobadas.
 * Bug 3 corregido: eliminado campo semaforo.
 */
const CSV_HEADERS: (keyof PerfilEstudiante)[] = [
  'ci_estudiante',
  'carrera',
  'promedio_parcial1',
  'promedio_parcial2',
  'materias_sin_parcial1',
  'materias_sin_parcial2',
  'promedio_clases_tardias',
  'probabilidad_abandono',
  'nivel_riesgo',
]

const CSV_HEADER_LABELS: Record<keyof PerfilEstudiante, string> = {
  ci_estudiante:           'CI Estudiante',
  carrera:                 'Carrera',
  promedio_parcial1:       'Promedio Parcial 1',
  promedio_parcial2:       'Promedio Parcial 2',
  materias_sin_parcial1:   'Materias Sin Parcial 1',
  materias_sin_parcial2:   'Materias Sin Parcial 2',
  promedio_clases_tardias: 'Promedio Clases Tardías',
  probabilidad_abandono:   'Probabilidad Abandono',
  nivel_riesgo:            'Nivel de Riesgo',
}

/**
 * Genera y descarga un archivo CSV con todos los perfiles de estudiantes.
 * Separador: ';' | Encoding: UTF-8 con BOM | Nombre: alertas_sat_udi_YYYY-MM-DD.csv
 */
export function exportarCsv(resultados: PerfilEstudiante[]): void {
  const headerRow = CSV_HEADERS.map((k) => CSV_HEADER_LABELS[k]).join(';')

  const dataRows = resultados.map((perfil) =>
    CSV_HEADERS.map((key) => {
      const value = perfil[key]
      const str = String(value ?? '')
      // Escapar valores que contengan el separador o comillas
      if (str.includes(';') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`
      }
      return str
    }).join(';')
  )

  // UTF-8 BOM para compatibilidad con Excel
  const bom = '\uFEFF'
  const csvContent = bom + [headerRow, ...dataRows].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const fecha = new Date().toISOString().split('T')[0] // YYYY-MM-DD
  const filename = `alertas_sat_udi_${fecha}.csv`

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
