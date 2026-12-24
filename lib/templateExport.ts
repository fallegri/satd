/**
 * Genera y descarga un archivo CSV de plantilla para el usuario.
 *
 * Columnas que el modelo realmente necesita:
 *   Ci Estudiante  → agrupa registros por estudiante
 *   Sigla Maestra  → identifica la materia (no entra al modelo)
 *   Carrera        → se muestra en resultados (no entra al modelo)
 *   Cantidad S/R   → genera Promedio_Clases_Tardias
 *   Parcial1       → genera Promedio_Parcial1 y Materias_Sin_Parcial1
 *   Parcial2       → genera Promedio_Parcial2 y Materias_Sin_Parcial2
 *
 * Nota Acumulada y Porcentaje Asistencia NO son necesarios.
 * El modelo no los usa — pueden incluirse sin problema pero se ignoran.
 */
export function descargarTemplateCsv(): void {
  const BOM = '\uFEFF' // UTF-8 BOM para compatibilidad con Excel

  const headers = [
    'Ci Estudiante',
    'Sigla Maestra',
    'Carrera',
    'Cantidad S/R',
    'Parcial1',
    'Parcial2',
  ].join(';')

  // 3 filas de ejemplo representativas
  const ejemplos = [
    ['12345678', 'SIS-101', 'Ingenieria de Sistemas', '0', '75', '68'].join(';'),
    ['23456789', 'DIS-202', 'Diseño Grafico',         '3', '52', '48'].join(';'),
    ['34567890', 'RED-305', 'Telecomunicaciones',     '8', '30', ''  ].join(';'),
  ]

  const csv = BOM + [headers, ...ejemplos].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href     = url
  link.download = 'plantilla_sat_udi.csv'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
